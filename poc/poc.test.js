import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { request as httpRequest } from "node:http";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createApp as createOpenApiApp } from "openapi-simple/v3";
import { createOpenApiBackendPoc } from "../server/openapiBackendPoc.js";

async function startPocServer() {
  const dataRoot = await mkdtemp(path.join(os.tmpdir(), "poc-openapi-backend-"));
  const openApiApp = await createOpenApiApp({
    openapi: { openapi: "3.0.3", info: { title: "Empty", version: "1.0.0" }, paths: {} },
    port: 0,
    dataRoot
  });
  const pocHandler = await createOpenApiBackendPoc({ store: openApiApp.store, apiRoot: "/poc" });
  const server = createServer((req, res) => {
    const parsedUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    return pocHandler(req, res, parsedUrl);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const close = async () => {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    await rm(dataRoot, { recursive: true, force: true });
  };
  return { baseUrl, dataRoot, close };
}

test("POST supports JSON (201 + Location), form-urlencoded (omitting blank optional), and 303 redirect", async () => {
  const { baseUrl, dataRoot, close } = await startPocServer();
  try {
    const jsonRes = await fetch(`${baseUrl}/poc/api/v1/appointments/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: "2026-12-31", patientName: "JSON Patient", mobile: "9876543210" })
    });
    assert.equal(jsonRes.status, 201);
    const jsonRow = await jsonRes.json();
    assert.equal(jsonRes.headers.get("location"), `/poc/api/v1/appointments/${jsonRow.id}`);
    assert.equal(jsonRes.headers.get("access-control-expose-headers"), "Location");

    const formRes = await fetch(`${baseUrl}/poc/api/v1/appointments/create`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ date: "2026-12-31", patientName: "Form Patient", mobile: "" })
    });
    assert.equal(formRes.status, 201);
    const formRow = await formRes.json();
    assert.equal(formRow.patientName, "Form Patient");
    assert.equal("mobile" in formRow, false);

    const redirectRes = await fetch(`${baseUrl}/poc/api/v1/appointments/create-and-redirect`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ date: "2026-12-31", patientName: "Redirect Patient", mobile: "" }),
      redirect: "manual"
    });
    assert.equal(redirectRes.status, 303);
    assert.equal(redirectRes.headers.get("location"), "/bookings/v7/poc-openapi-backend.html");
    assert.equal(await redirectRes.text(), "");

    const badRedirect = await fetch(`${baseUrl}/poc/api/v1/appointments/create-and-redirect`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ date: "2026-12-31", patientName: "", mobile: "123" }),
      redirect: "manual"
    });
    assert.equal(badRedirect.status, 400);
    assert.equal(badRedirect.headers.get("location"), null);

    const stored = JSON.parse(await readFile(path.join(dataRoot, "appointments.json"), "utf8"));
    assert.equal(stored.length, 3);
  } finally {
    await close();
  }
});

test("POST rejects invalid JSON, missing required fields, extra properties, and >1MB bodies", async () => {
  const { baseUrl, close } = await startPocServer();
  try {
    assert.equal((await fetch(`${baseUrl}/poc/api/v1/appointments/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json"
    })).status, 400);

    assert.equal((await fetch(`${baseUrl}/poc/api/v1/appointments/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: "2026-12-31" })
    })).status, 400);

    assert.equal((await fetch(`${baseUrl}/poc/api/v1/appointments/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: "2026-12-31", patientName: "Ravi", extra: true })
    })).status, 400);

    assert.equal((await fetch(`${baseUrl}/poc/api/v1/appointments/create`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ date: "2026-12-31", patientName: "Ravi", mobile: "123" })
    })).status, 400);

    assert.equal((await fetch(`${baseUrl}/poc/api/v1/appointments/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: "2026-12-31", patientName: "A".repeat(1024 * 1024 + 10) })
    })).status, 413);
  } finally {
    await close();
  }
});

test("GET, PATCH, PUT, and DELETE work via both ?id= and /{id} with strict semantics", async () => {
  const { baseUrl, close } = await startPocServer();
  try {
    const created = await (await fetch(`${baseUrl}/poc/api/v1/appointments/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: "2026-12-31", patientName: "Ravi", mobile: "9876543210" })
    })).json();

    // Static /show must beat /{id}.
    assert.equal((await (await fetch(`${baseUrl}/poc/api/v1/appointments/show`)).json()).length, 1);
    assert.equal((await fetch(`${baseUrl}/poc/api/v1/appointments/show?id=${created.id}`)).status, 200);
    assert.equal((await fetch(`${baseUrl}/poc/api/v1/appointments/${created.id}`)).status, 200);
    assert.equal((await fetch(`${baseUrl}/poc/api/v1/appointments/show?id=999999`)).status, 404);
    assert.equal((await fetch(`${baseUrl}/poc/api/v1/appointments/01`)).status, 404);

    // PATCH via ?id= (JSON) and /{id} (form-urlencoded).
    assert.equal((await fetch(`${baseUrl}/poc/api/v1/appointments/update`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ patientName: "Missing ID" })
    })).status, 400);

    const patchQuery = await fetch(`${baseUrl}/poc/api/v1/appointments/update?id=${created.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ patientName: "Ravi Q" })
    });
    assert.equal(patchQuery.status, 200);
    assert.equal((await patchQuery.json()).mobile, "9876543210");

    const patchParam = await fetch(`${baseUrl}/poc/api/v1/appointments/${created.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ patientName: "Ravi P" })
    });
    assert.equal(patchParam.status, 200);
    const patched = await patchParam.json();
    assert.equal(patched.id, created.id);
    assert.equal(patched.patientName, "Ravi P");
    assert.equal(patched.mobile, "9876543210");

    // PUT full replace omits missing optional mobile and preserves id.
    assert.equal((await fetch(`${baseUrl}/poc/api/v1/appointments/${created.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: "2026-12-31" })
    })).status, 400);

    const putRes = await fetch(`${baseUrl}/poc/api/v1/appointments/${created.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ date: "2027-01-01", patientName: "Meera", mobile: "" })
    });
    assert.equal(putRes.status, 200);
    const replaced = await putRes.json();
    assert.equal(replaced.id, created.id);
    assert.equal(replaced.patientName, "Meera");
    assert.equal("mobile" in replaced, false);

    // DELETE via ?id= and /{id}.
    assert.equal((await fetch(`${baseUrl}/poc/api/v1/appointments/delete`, { method: "DELETE" })).status, 400);
    assert.equal((await fetch(`${baseUrl}/poc/api/v1/appointments/${created.id}`, { method: "DELETE" })).status, 204);
    assert.equal((await fetch(`${baseUrl}/poc/api/v1/appointments/${created.id}`, { method: "DELETE" })).status, 404);
  } finally {
    await close();
  }
});

test("handles OPTIONS/405 Allow headers, 404, bad encoding, and 10 concurrent POST writes", async () => {
  const { baseUrl, close } = await startPocServer();
  try {
    // Because /{id} shares the same prefix as /show, PUT/PATCH/DELETE also match /{id} with id="show",
    // while POST is rejected with 405 and an accurate Allow header.
    const opts = await fetch(`${baseUrl}/poc/api/v1/appointments/show`, { method: "OPTIONS" });
    assert.equal(opts.status, 204);
    assert.equal(opts.headers.get("allow"), "GET, PUT, PATCH, DELETE, OPTIONS");

    const badMethod = await fetch(`${baseUrl}/poc/api/v1/appointments/show`, { method: "POST" });
    assert.equal(badMethod.status, 405);
    assert.equal(badMethod.headers.get("allow"), "GET, PUT, PATCH, DELETE, OPTIONS");

    assert.equal((await fetch(`${baseUrl}/poc/api/v1/unknown`)).status, 404);

    const badEncoding = await new Promise((resolve, reject) => {
      const req = httpRequest(`${baseUrl}/`, { path: "/poc/api/v1/appointments/%E0%A4%A" }, (res) => {
        res.resume();
        resolve(res.statusCode);
      });
      req.on("error", reject);
      req.end();
    });
    assert.equal(badEncoding, 400);

    const created = await Promise.all(
      Array.from({ length: 10 }, (_, i) => fetch(`${baseUrl}/poc/api/v1/appointments/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: "2026-12-31", patientName: `Patient ${i}`, mobile: `987654321${i}` })
      }))
    );
    assert.ok(created.every((res) => res.status === 201));
    assert.equal((await (await fetch(`${baseUrl}/poc/api/v1/appointments/show`)).json()).length, 10);
  } finally {
    await close();
  }
});
