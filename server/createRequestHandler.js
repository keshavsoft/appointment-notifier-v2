import { createStaticHandler } from "./static-simple/index.js";

function normalizePathname(pathname) {
  return pathname.length > 1 && pathname.endsWith("/")
    ? pathname.replace(/\/+$/, "") || "/"
    : pathname;
}

function isApiPath(pathname) {
  return pathname === "/api" || pathname.startsWith("/api/") || pathname.startsWith("/uploads/");
}

export function createRequestHandler({ openApiApp, publicDir }) {
  const openApiPaths = new Set([
    "/openapi3.json",
    ...openApiApp.routes.map((route) => route.path)
  ]);
  const handleStatic = createStaticHandler({ rootDir: publicDir });
  const handleOpenApi = openApiApp.handleRequest
    ?? ((req, res) => openApiApp.server.emit("request", req, res));

  return (req, res) => {
    let parsedUrl;
    try {
      parsedUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    } catch {
      return handleOpenApi(req, res);
    }

    const pathname = normalizePathname(parsedUrl.pathname);
    if (openApiPaths.has(pathname) || isApiPath(pathname)) {
      return handleOpenApi(req, res, parsedUrl);
    }

    return handleStatic(req, res, parsedUrl);
  };
}
