function buildUrl(endpoint, id) {
  if (!endpoint?.path) throw new Error("Missing OpenAPI endpoint definition");
  if (id === undefined || id === null || id === "") return endpoint.path;

  if (endpoint.path.includes("{")) {
    return endpoint.path.replace(/\{[^}]+\}/, encodeURIComponent(String(id)));
  }

  const separator = endpoint.path.includes("?") ? "&" : "?";
  return `${endpoint.path}${separator}id=${encodeURIComponent(String(id))}`;
}

async function parseResponse(response) {
  if (response.status === 204) return null;
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { error: text };
  }
}

function formatError(body, status) {
  const detail = body?.details?.[0]?.message ? ` (${body.details[0].message})` : "";
  return `${body?.error || `HTTP ${status}`}${detail}`;
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, options);
  const data = await parseResponse(response);
  if (!response.ok) {
    throw new Error(formatError(data, response.status));
  }
  return data;
}

export function createApiClient(endpoints) {
  return {
    list: () => requestJson(buildUrl(endpoints.GET)),
    readById: (id) => requestJson(buildUrl(endpoints.GET, id)),
    create: (payload) => requestJson(buildUrl(endpoints.POST), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }),
    update: (id, payload) => {
      const endpoint = endpoints.PATCH ?? endpoints.PUT;
      const method = endpoints.PATCH ? "PATCH" : "PUT";
      return requestJson(buildUrl(endpoint, id), {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    },
    remove: (id) => requestJson(buildUrl(endpoints.DELETE, id), { method: "DELETE" })
  };
}
