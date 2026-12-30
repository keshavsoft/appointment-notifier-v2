import test from "node:test";
import assert from "node:assert/strict";
import { createServer, request as httpRequest } from "node:http";
import { once } from "node:events";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import createStaticDefault, { createStaticHandler, MIME_TYPES, serveStatic } from "../index.js";

async function startStaticTestServer(options = {}) {
  const rootDir = await mkdtemp(path.join(os.tmpdir(), "static-simple-test-"));
  await mkdir(path.join(rootDir, "sub"), { recursive: true });
  await mkdir(path.join(rootDir, "empty"), { recursive: true });
  await writeFile(path.join(rootDir, "index.html"), "<h1>Home</h1>");
  await writeFile(path.join(rootDir, "sub", "index.html"), "<h1>Sub</h1>");
  await writeFile(path.join(rootDir, "audio.mp3"), "0123456789");
  await writeFile(path.join(rootDir, "icon.svg"), "<svg></svg>");
  await writeFile(path.join(rootDir, "file.bin"), "bin");

  const handler = createStaticHandler({ rootDir, ...options });
  const server = createServer(handler);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const close = async () => {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    await rm(rootDir, { recursive: true, force: true });
  };
  return { baseUrl, rootDir, close };
}

test("serves index.html, directory redirects, HEAD, and fallback MIME types", async () => {
  assert.equal(createStaticDefault, createStaticHandler);
  assert.equal(MIME_TYPES[".mp3"], "audio/mpeg");

  const { baseUrl, close } = await startStaticTestServer();
  try {
    const home = await fetch(`${baseUrl}/`);
    assert.equal(home.status, 200);
    assert.equal(home.headers.get("content-type"), "text/html; charset=utf-8");
    assert.equal(home.headers.get("accept-ranges"), "bytes");
    assert.equal(await home.text(), "<h1>Home</h1>");

    const redirect = await fetch(`${baseUrl}/sub?room=101`, { redirect: "manual" });
    assert.equal(redirect.status, 301);
    assert.equal(redirect.headers.get("location"), "/sub/?room=101");

    const sub = await fetch(`${baseUrl}/sub/`);
    assert.equal(sub.status, 200);
    assert.equal(await sub.text(), "<h1>Sub</h1>");

    const head = await fetch(`${baseUrl}/audio.mp3`, { method: "HEAD" });
    assert.equal(head.status, 200);
    assert.equal(head.headers.get("content-type"), "audio/mpeg");
    assert.equal(head.headers.get("content-length"), "10");
    assert.equal(await head.text(), "");

    const bin = await fetch(`${baseUrl}/file.bin`);
    assert.equal(bin.status, 200);
    assert.equal(bin.headers.get("content-type"), "application/octet-stream");
  } finally {
    await close();
  }
});

test("supports byte ranges (206, suffix, open-ended, HEAD, 416)", async () => {
  const { baseUrl, close } = await startStaticTestServer();
  try {
    const slice = await fetch(`${baseUrl}/audio.mp3`, { headers: { Range: "bytes=2-5" } });
    assert.equal(slice.status, 206);
    assert.equal(slice.headers.get("content-range"), "bytes 2-5/10");
    assert.equal(slice.headers.get("content-length"), "4");
    assert.equal(await slice.text(), "2345");

    const suffix = await fetch(`${baseUrl}/audio.mp3`, { headers: { Range: "bytes=-3" } });
    assert.equal(suffix.status, 206);
    assert.equal(suffix.headers.get("content-range"), "bytes 7-9/10");
    assert.equal(await suffix.text(), "789");

    const open = await fetch(`${baseUrl}/audio.mp3`, { headers: { Range: "bytes=6-" } });
    assert.equal(open.status, 206);
    assert.equal(await open.text(), "6789");

    const headRange = await fetch(`${baseUrl}/audio.mp3`, {
      method: "HEAD",
      headers: { Range: "bytes=0-3" }
    });
    assert.equal(headRange.status, 206);
    assert.equal(headRange.headers.get("content-length"), "4");
    assert.equal(await headRange.text(), "");

    const invalid = await fetch(`${baseUrl}/audio.mp3`, { headers: { Range: "bytes=20-30" } });
    assert.equal(invalid.status, 416);
    assert.equal(invalid.headers.get("content-range"), "bytes */10");
  } finally {
    await close();
  }
});

test("enforces method checks, path safety, and 404 responses", async () => {
  const { baseUrl, rootDir, close } = await startStaticTestServer();
  try {
    const post = await fetch(`${baseUrl}/index.html`, { method: "POST" });
    assert.equal(post.status, 405);
    assert.equal(post.headers.get("allow"), "GET, HEAD");

    const rawTraversalStatus = await new Promise((resolve, reject) => {
      const req = httpRequest(`${baseUrl}/`, { path: "/..%5csecret.txt" }, (res) => {
        res.resume();
        resolve(res.statusCode);
      });
      req.on("error", reject);
      req.end();
    });
    assert.equal(rawTraversalStatus, 403);

    let directStatus;
    const fakeRes = {
      writeHead(status) { directStatus = status; },
      end() {}
    };
    await serveStatic({ method: "GET", headers: {} }, fakeRes, { pathname: "/../secret.txt", search: "" }, rootDir);
    assert.equal(directStatus, 403);

    const nullByte = await fetch(`${baseUrl}/index.html%00.txt`);
    assert.equal(nullByte.status, 400);

    const badEncoding = await fetch(`${baseUrl}/%E0%A4%A`);
    assert.equal(badEncoding.status, 400);

    assert.equal((await fetch(`${baseUrl}/missing.html`)).status, 404);
    assert.equal((await fetch(`${baseUrl}/empty/`)).status, 404);
  } finally {
    await close();
  }
});

test("supports custom mimeTypes, custom indexFile, and validates rootDir", async () => {
  assert.throws(() => createStaticHandler(), TypeError);
  assert.throws(() => createStaticHandler({ rootDir: "   " }), TypeError);

  const { baseUrl, rootDir, close } = await startStaticTestServer({
    indexFile: "home.html",
    mimeTypes: { ".svg": "image/svg+xml" }
  });
  try {
    await writeFile(path.join(rootDir, "home.html"), "<h1>Custom</h1>");

    const home = await fetch(`${baseUrl}/`);
    assert.equal(home.status, 200);
    assert.equal(await home.text(), "<h1>Custom</h1>");

    const svg = await fetch(`${baseUrl}/icon.svg`);
    assert.equal(svg.status, 200);
    assert.equal(svg.headers.get("content-type"), "image/svg+xml");

    const defaultMime = await fetch(`${baseUrl}/audio.mp3`);
    assert.equal(defaultMime.status, 200);
    assert.equal(defaultMime.headers.get("content-type"), "audio/mpeg");
  } finally {
    await close();
  }
});
