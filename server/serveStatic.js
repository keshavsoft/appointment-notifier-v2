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

export async function serveStatic(req, res, parsedUrl, publicDir) {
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

  let targetPath = path.resolve(publicDir, decodedPath.replace(/^[/\\]+/, ""));
  if (targetPath !== publicDir && !targetPath.startsWith(publicDir + path.sep)) {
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
  const baseHeaders = {
    "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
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
