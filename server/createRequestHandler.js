import { sendText, serveStatic } from "./serveStatic.js";

function normalizePathname(pathname) {
  return pathname.length > 1 && pathname.endsWith("/")
    ? pathname.replace(/\/+$/, "") || "/"
    : pathname;
}

export function createRequestHandler({ openApiApp, publicDir }) {
  const openApiPaths = new Set([
    "/openapi3.json",
    ...openApiApp.routes.map((route) => route.path)
  ]);

  return (req, res) => {
    let parsedUrl;
    try {
      parsedUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    } catch {
      return openApiApp.server.emit("request", req, res);
    }

    if (openApiPaths.has(normalizePathname(parsedUrl.pathname))) {
      return openApiApp.server.emit("request", req, res);
    }

    serveStatic(req, res, parsedUrl, publicDir).catch((error) => {
      console.error(error);
      if (!res.headersSent) sendText(res, 500, "Internal Server Error");
      else res.destroy();
    });
  };
}
