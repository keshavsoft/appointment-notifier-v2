import { createStaticHandler } from "./static-simple/index.js";

function normalizePathname(pathname) {
  return pathname.length > 1 && pathname.endsWith("/")
    ? pathname.replace(/\/+$/, "") || "/"
    : pathname;
}

function isApiPath(pathname) {
  return pathname === "/api" || pathname.startsWith("/api/");
}

export function createRequestHandler({ openApiApp, publicDir, pocHandler }) {
  const openApiPaths = new Set([
    "/openapi3.json",
    ...openApiApp.routes.map((route) => route.path)
  ]);
  const handleStatic = createStaticHandler({ rootDir: publicDir });

  return (req, res) => {
    let parsedUrl;
    try {
      parsedUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    } catch {
      return openApiApp.server.emit("request", req, res);
    }

    const pathname = normalizePathname(parsedUrl.pathname);
    if (pocHandler && (pathname === "/poc" || pathname.startsWith("/poc/"))) {
      return pocHandler(req, res, parsedUrl);
    }
    if (openApiPaths.has(pathname) || isApiPath(pathname)) {
      return openApiApp.server.emit("request", req, res);
    }

    return handleStatic(req, res, parsedUrl);
  };
}
