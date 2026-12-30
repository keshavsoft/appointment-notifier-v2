import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp as createOpenApiApp } from "openapi-simple/v3";
import { createRequestHandler } from "./server/createRequestHandler.js";
import { createOpenApiBackendPoc } from "./server/openapiBackendPoc.js";
import { attachSocketIoServer as attachSocketIoV8 } from "./ws/socketio/v8/attachSocketIoServer.js";

if (process.env.NODE_ENV !== "production" && typeof process.loadEnvFile === "function") {
  try { process.loadEnvFile(); } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

const PORT = Number(process.env.PORT) || 3001;
const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(ROOT_DIR, "public");

const openApiApp = await createOpenApiApp({
  openapiPath: "./openapi3.json",
  port: 0,
  dataRoot: "./data"
});

const pocHandler = await createOpenApiBackendPoc({
  store: openApiApp.store,
  apiRoot: "/poc"
});

const httpServer = createServer(createRequestHandler({ openApiApp, publicDir: PUBLIC_DIR, pocHandler }));
attachSocketIoV8(httpServer, { path: "/socket.io/v8" });

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`CareCall server listening on http://0.0.0.0:${PORT}`);
  console.log("Socket.IO V8: /socket.io/v8");
  console.log("OpenAPI 3 spec: /openapi3.json");
  for (const route of openApiApp.routes) {
    console.log(`OpenAPI 3 route: ${route.method} ${route.path} -> data/${route.resourceName}.json`);
  }
  console.log("POC (openapi-backend): /poc/api/v1/appointments/{show,create,create-and-redirect,update,delete,:id}");
  console.log("POC page: /bookings/v7/poc-openapi-backend.html");
});
