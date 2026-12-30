import { readFile } from "node:fs/promises";
import { OpenAPIBackend } from "openapi-backend";

const CANONICAL_INTEGER_PATTERN = /^(?:0|-?[1-9]\d*)$/;
const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];
const DEFAULT_SPEC_URL = new URL("./poc-openapi3.json", import.meta.url);
const MAX_BODY_BYTES = 1024 * 1024;

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...extraHeaders });
  res.end(JSON.stringify(data));
}

function sendNoContent(res, status = 204, extraHeaders = {}) {
  res.writeHead(status, extraHeaders);
  res.end();
}

function getQueryId(query) {
  const rawId = Array.isArray(query?.id) ? query.id[0] : query?.id;
  return typeof rawId === "string" ? rawId.trim() : "";
}

function getSafeRedirectLocation(operation) {
  const value = operation?.responses?.["303"]?.headers?.Location?.schema?.default;
  if (typeof value !== "string") return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  return value;
}

async function runWithId(rawId, operation) {
  let result = await operation(rawId);
  if (result == null && CANONICAL_INTEGER_PATTERN.test(rawId)) {
    result = await operation(Number(rawId));
  }
  return result;
}

function requiredFieldsForForm(operation) {
  const schema = operation?.requestBody?.content?.["application/x-www-form-urlencoded"]?.schema;
  return new Set(Array.isArray(schema?.required) ? schema.required : []);
}

async function readRequestBody(req, operation) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      throw Object.assign(new Error("Request body too large"), { status: 413 });
    }
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return undefined;

  const contentType = String(req.headers["content-type"] || "").toLowerCase();
  if (contentType.includes("application/x-www-form-urlencoded")) {
    const required = requiredFieldsForForm(operation);
    const body = {};
    for (const [key, value] of new URLSearchParams(raw)) {
      if (value === "" && !required.has(key)) continue;
      body[key] = value;
    }
    return body;
  }

  try {
    return JSON.parse(raw);
  } catch {
    throw Object.assign(new Error("Request body must be valid JSON"), { status: 400 });
  }
}

function allowedMethodsFor(api, pathname) {
  const allowed = HTTP_METHODS.filter((method) =>
    Boolean(api.router.matchOperation({ method, path: pathname, headers: {} }))
  );
  return allowed.length > 0 ? [...allowed, "OPTIONS"].join(", ") : null;
}

function hasValidEncoding(pathname) {
  try {
    return !decodeURIComponent(pathname).includes("\0");
  } catch {
    return false;
  }
}

export async function createOpenApiBackendPoc({ openapi, store, apiRoot = "/poc" }) {
  const spec = openapi
    ? structuredClone(openapi)
    : JSON.parse(await readFile(DEFAULT_SPEC_URL, "utf8"));
  const appointments = store.resource("appointments");
  const api = new OpenAPIBackend({
    definition: spec,
    apiRoot,
    strict: true
  });

  const handleReadById = async (id, res) => {
    if (!id) return sendJson(res, 400, { error: "Appointment id is required" });
    const row = await runWithId(id, (candidate) => appointments.readById(candidate));
    if (row == null) return sendJson(res, 404, { error: "Not found" });
    return sendJson(res, 200, row);
  };

  const handlePatch = async (id, body, res) => {
    if (!id) return sendJson(res, 400, { error: "Appointment id is required" });
    const updated = await runWithId(id, (candidate) => appointments.updateById(candidate, body));
    if (updated == null) return sendJson(res, 404, { error: "Not found" });
    return sendJson(res, 200, updated);
  };

  const handleDelete = async (id, res) => {
    if (!id) return sendJson(res, 400, { error: "Appointment id is required" });
    const deleted = await runWithId(id, (candidate) => appointments.deleteById(candidate));
    if (deleted == null) return sendJson(res, 404, { error: "Not found" });
    return sendNoContent(res, 204);
  };

  api.register({
    showAppointments: async (c, _req, res) => {
      const id = getQueryId(c.request.query);
      if (!id) return sendJson(res, 200, await appointments.readAll());
      return handleReadById(id, res);
    },

    getAppointmentById: (c, _req, res) => handleReadById(c.request.params.id, res),

    createAppointment: async (c, _req, res) => {
      const created = await appointments.append(c.request.requestBody);
      return sendJson(res, 201, created, {
        Location: `${apiRoot}/api/v1/appointments/${encodeURIComponent(String(created.id))}`,
        "Access-Control-Expose-Headers": "Location"
      });
    },

    createAppointmentAndRedirect: async (c, _req, res) => {
      const created = await appointments.append(c.request.requestBody);
      const location = getSafeRedirectLocation(c.operation);
      if (!location) {
        return sendJson(res, 201, created);
      }
      return sendNoContent(res, 303, {
        Location: location,
        "Access-Control-Expose-Headers": "Location"
      });
    },

    replaceAppointmentById: async (c, _req, res) => {
      const id = c.request.params.id;
      const replaced = await runWithId(id, (candidate) =>
        appointments.replaceById(candidate, c.request.requestBody)
      );
      if (replaced == null) return sendJson(res, 404, { error: "Not found" });
      return sendJson(res, 200, replaced);
    },

    updateAppointmentByQuery: (c, _req, res) =>
      handlePatch(getQueryId(c.request.query), c.request.requestBody, res),

    updateAppointmentById: (c, _req, res) =>
      handlePatch(c.request.params.id, c.request.requestBody, res),

    deleteAppointmentByQuery: (c, _req, res) =>
      handleDelete(getQueryId(c.request.query), res),

    deleteAppointmentById: (c, _req, res) =>
      handleDelete(c.request.params.id, res),

    validationFail: (c, _req, res) => sendJson(res, 400, {
      error: "Validation failed",
      details: c.validation.errors
    }),

    methodNotAllowed: (_c, req, res) => {
      const parsed = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
      const allow = allowedMethodsFor(api, parsed.pathname);
      return sendJson(res, 405, { error: "Method not allowed" }, allow ? { Allow: allow } : {});
    },

    notFound: (_c, _req, res) => sendJson(res, 404, { error: "Not found" }),
    notImplemented: (_c, _req, res) => sendJson(res, 501, { error: "Not implemented" })
  });

  await api.init();

  return async (req, res, parsedUrl) => {
    try {
      if (!hasValidEncoding(parsedUrl.pathname)) {
        return sendJson(res, 400, { error: "Invalid URL encoding" });
      }

      if (req.method === "OPTIONS") {
        const allow = allowedMethodsFor(api, parsedUrl.pathname);
        if (!allow) return sendJson(res, 404, { error: "Not found" });
        return sendNoContent(res, 204, {
          Allow: allow,
          "Access-Control-Allow-Methods": allow
        });
      }

      const hasBody = ["POST", "PUT", "PATCH"].includes(req.method);
      const matchedOperation = hasBody
        ? api.router.matchOperation({ method: req.method, path: parsedUrl.pathname, headers: req.headers })
        : undefined;
      const body = hasBody ? await readRequestBody(req, matchedOperation) : undefined;

      await api.handleRequest({
        method: req.method,
        path: parsedUrl.pathname,
        query: parsedUrl.search,
        body,
        headers: req.headers
      }, req, res);
    } catch (error) {
      const status = Number.isInteger(error.status) ? error.status : 500;
      if (status >= 500) console.error(error);
      if (!res.headersSent) {
        sendJson(res, status, { error: status >= 500 ? "Internal server error" : error.message });
      }
    }
  };
}
