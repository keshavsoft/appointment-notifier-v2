import { createServer } from "node:http";
import { Hono } from "hono";
import { getRequestListener } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { createApp as createOpenApiApp } from "openapi-simple";
import { attachSocketIoServer as attachSocketIoV8 } from "./ws/socketio/v8/attachSocketIoServer.js";

if (process.env.NODE_ENV !== "production" && typeof process.loadEnvFile === "function") {
  try { process.loadEnvFile(); } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
};

const PORT = Number(process.env.PORT) || 3001;
const openApiApp = await createOpenApiApp({
  openapiPath: "./openapi3.json",
  port: 0,
  dataRoot: "./data"
});
const openApiPaths = new Set([
  "/openapi3.json",
  ...openApiApp.routes.map((route) => route.path)
]);

const staticApp = new Hono();
staticApp.use("/*", serveStatic({ root: "./public" }));
const staticListener = getRequestListener(staticApp.fetch);

const httpServer = createServer((req, res) => {
  let pathname = "/";
  try {
    const raw = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`).pathname;
    pathname = raw.length > 1 && raw.endsWith("/") ? raw.replace(/\/+$/, "") || "/" : raw;
  } catch {
    return openApiApp.server.emit("request", req, res);
  }
  if (openApiPaths.has(pathname)) {
    return openApiApp.server.emit("request", req, res);
  }
  return staticListener(req, res);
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
