const statusEl = document.getElementById("status");
const bodyEl = document.getElementById("routes-body");
const rawEl = document.getElementById("raw-spec");

function cell(text, className = "") {
  const td = document.createElement("td");
  if (className) td.className = className;
  td.textContent = text;
  return td;
}

async function loadSpec() {
  try {
    const res = await fetch("/openapi3.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const spec = await res.json();
    rawEl.textContent = JSON.stringify(spec, null, 2);

    const rows = [];
    for (const [routePath, pathItem] of Object.entries(spec.paths ?? {})) {
      for (const [method, op] of Object.entries(pathItem ?? {})) {
        const types = Object.keys(op?.requestBody?.content ?? {});
        const codes = Object.keys(op?.responses ?? {});
        rows.push({
          method: method.toUpperCase(),
          routePath,
          operationId: op?.operationId || "—",
          types: types.length ? types.join(", ") : "—",
          codes: codes.length ? codes.join(", ") : "—"
        });
      }
    }

    bodyEl.textContent = "";
    for (const r of rows) {
      const tr = document.createElement("tr");
      tr.append(
        cell(r.method, `method method-${r.method.toLowerCase()}`),
        cell(r.routePath, "mono"),
        cell(r.operationId, "mono"),
        cell(r.types),
        cell(r.codes)
      );
      bodyEl.append(tr);
    }

    statusEl.textContent = `${spec.info?.title || "API"} v${spec.info?.version || "?"} — ${rows.length} operations loaded.`;
  } catch (err) {
    statusEl.textContent = `Could not load /openapi3.json: ${err.message}`;
  }
}

loadSpec();
