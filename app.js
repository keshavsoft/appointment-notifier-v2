import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp as createOpenApiApp } from "openapi-simple";
import { attachSocketIoServer as attachSocketIoV8 } from "./ws/socketio/v8/attachSocketIoServer.js";

if (process.env.NODE_ENV !== "production" && typeof process.loadEnvFile === "function") {
  try { process.loadEnvFile(); } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

const PORT = Number(process.env.PORT) || 3001;
const PUBLIC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "public");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav"
};

function sendText(res, status, message, headers = {}) {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8", ...headers });
  res.end(message);
}

async function serveStatic(req, res, parsedUrl) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return sendText(res, 405, "Method Not Allowed", { Allow: "GET, HEAD" });
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(parsedUrl.pathname);
  } catch {
    return sendText(res, 400, "Bad Request");
  }
  if (decodedPath.includes("\0")) return sendText(res, 400, "Bad Request");

  let targetPath = path.resolve(PUBLIC_DIR, decodedPath.replace(/^[/\\]+/, ""));
  if (targetPath !== PUBLIC_DIR && !targetPath.startsWith(PUBLIC_DIR + path.sep)) {
    return sendText(res, 403, "Forbidden");
  }

  let info;
  try {
    info = await stat(targetPath);
  } catch {
    return sendText(res, 404, "Not Found");
  }

  if (info.isDirectory()) {
    if (!parsedUrl.pathname.endsWith("/")) {
      res.writeHead(301, { Location: `${parsedUrl.pathname}/${parsedUrl.search}` });
      return res.end();
    }
    targetPath = path.join(targetPath, "index.html");
    try {
      info = await stat(targetPath);
    } catch {
      return sendText(res, 404, "Not Found");
    }
  }

  const ext = path.extname(targetPath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  const baseHeaders = { "Content-Type": contentType, "Accept-Ranges": "bytes" };

  const rangeHeader = req.headers.range;
  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
    if (!match || (!match[1] && !match[2])) {
      res.writeHead(416, { ...baseHeaders, "Content-Range": `bytes */${info.size}` });
      return res.end();
    }
    const start = match[1] ? Number(match[1]) : Math.max(0, info.size - Number(match[2]));
    const end = match[1] ? (match[2] ? Math.min(Number(match[2]), info.size - 1) : info.size - 1) : info.size - 1;
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start > end || start >= info.size) {
      res.writeHead(416, { ...baseHeaders, "Content-Range": `bytes */${info.size}` });
      return res.end();
    }
    res.writeHead(206, {
      ...baseHeaders,
      "Content-Range": `bytes ${start}-${end}/${info.size}`,
      "Content-Length": end - start + 1
    });
    if (req.method === "HEAD") return res.end();
    return createReadStream(targetPath, { start, end }).on("error", () => res.destroy()).pipe(res);
  }

  res.writeHead(200, { ...baseHeaders, "Content-Length": info.size });
  if (req.method === "HEAD") return res.end();
  return createReadStream(targetPath).on("error", () => res.destroy()).pipe(res);
}

const openApiApp = await createOpenApiApp({
  openapiPath: "./openapi3.json",
  port: 0,
  dataRoot: "./data"
});
const openApiPaths = new Set([
  "/openapi3.json",
  ...openApiApp.routes.map((route) => route.path)
]);

const httpServer = createServer((req, res) => {
  let parsedUrl;
  try {
    parsedUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  } catch {
    return openApiApp.server.emit("request", req, res);
  }
  const raw = parsedUrl.pathname;
  const normalized = raw.length > 1 && raw.endsWith("/") ? raw.replace(/\/+$/, "") || "/" : raw;
  if (openApiPaths.has(normalized)) {
    return openApiApp.server.emit("request", req, res);
  }
  serveStatic(req, res, parsedUrl).catch((error) => {
    console.error(error);
    if (!res.headersSent) sendText(res, 500, "Internal Server Error");
    else res.destroy();
  });
});

// Only the highest Socket.IO server version is attached.
attachSocketIoV8(httpServer, { path: "/socket.io/v8" });

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`CareCall server listening on http://0.0.0.0:${PORT}`);
  console.log("Socket.IO V8: /socket.io/v8");
  console.log("OpenAPI 3 spec: /openapi3.json");
  for (const route of openApiApp.routes) {
    console.log(`OpenAPI 3 route: ${route.method} ${route.path} -> data/${route.resourceName}.json`);
  }
});
