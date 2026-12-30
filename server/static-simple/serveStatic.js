import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { MIME_TYPES } from "./mimeTypes.js";

export function sendText(res, status, message, headers = {}) {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8", ...headers });
  res.end(message);
}

function parseByteRange(header, totalSize) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2])) return null;

  const start = match[1] ? Number(match[1]) : Math.max(0, totalSize - Number(match[2]));
  const end = match[1]
    ? (match[2] ? Math.min(Number(match[2]), totalSize - 1) : totalSize - 1)
    : totalSize - 1;

  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start > end || start >= totalSize) {
    return null;
  }
  return { start, end };
}

function resolveMimeTypes(customMimeTypes) {
  return customMimeTypes ? { ...MIME_TYPES, ...customMimeTypes } : MIME_TYPES;
}

export async function serveStatic(req, res, parsedUrl, rootDir, options = {}) {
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

  const resolvedRoot = path.resolve(rootDir);
  let targetPath = path.resolve(resolvedRoot, decodedPath.replace(/^[/\\]+/, ""));
  if (targetPath !== resolvedRoot && !targetPath.startsWith(resolvedRoot + path.sep)) {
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
    const indexFile = options.indexFile ?? "index.html";
    targetPath = path.join(targetPath, indexFile);
    try {
      info = await stat(targetPath);
    } catch {
      return sendText(res, 404, "Not Found");
    }
    if (info.isDirectory()) return sendText(res, 404, "Not Found");
  }

  const mimeTypes = options.mimeTypes ?? MIME_TYPES;
  const ext = path.extname(targetPath).toLowerCase();
  const baseHeaders = {
    "Content-Type": mimeTypes[ext] || "application/octet-stream",
    "Accept-Ranges": "bytes"
  };

  if (req.headers.range) {
    const range = parseByteRange(req.headers.range, info.size);
    if (!range) {
      res.writeHead(416, { ...baseHeaders, "Content-Range": `bytes */${info.size}` });
      return res.end();
    }
    res.writeHead(206, {
      ...baseHeaders,
      "Content-Range": `bytes ${range.start}-${range.end}/${info.size}`,
      "Content-Length": range.end - range.start + 1
    });
    if (req.method === "HEAD") return res.end();
    return createReadStream(targetPath, range).on("error", () => res.destroy()).pipe(res);
  }

  res.writeHead(200, { ...baseHeaders, "Content-Length": info.size });
  if (req.method === "HEAD") return res.end();
  return createReadStream(targetPath).on("error", () => res.destroy()).pipe(res);
}

export function createStaticHandler({
  rootDir,
  indexFile = "index.html",
  mimeTypes
} = {}) {
  if (typeof rootDir !== "string" || !rootDir.trim()) {
    throw new TypeError("rootDir must be a non-empty string");
  }

  const resolvedRoot = path.resolve(rootDir);
  const resolvedOptions = {
    indexFile,
    mimeTypes: resolveMimeTypes(mimeTypes)
  };

  return (req, res, parsedUrl) => {
    let url = parsedUrl;
    if (!url) {
      try {
        url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
      } catch {
        return sendText(res, 400, "Bad Request");
      }
    }

    return serveStatic(req, res, url, resolvedRoot, resolvedOptions).catch((error) => {
      console.error(error);
      if (!res.headersSent) sendText(res, 500, "Internal Server Error");
      else res.destroy();
    });
  };
}
