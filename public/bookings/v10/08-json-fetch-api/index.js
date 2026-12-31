const idEl = document.getElementById("id-input");
const dateEl = document.getElementById("date-input");
const nameEl = document.getElementById("name-input");
const statusPill = document.getElementById("status-pill");
const locationLine = document.getElementById("location-line");
const outputEl = document.getElementById("output");

const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
dateEl.value = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;

async function run(label, url, options = {}) {
  statusPill.textContent = `Sending ${label}…`;
  locationLine.textContent = "";
  try {
    const res = await fetch(url, options);
    const location = res.headers.get("location");
    statusPill.textContent = `${label} → HTTP ${res.status} ${res.statusText}`;
    statusPill.className = res.ok ? "status-pill ok" : "status-pill err";
    locationLine.textContent = location ? `Location: ${location}` : "";

    if (res.status === 204) {
      outputEl.textContent = "(204 No Content)";
      return null;
    }

    const text = await res.text();
    try {
      const json = JSON.parse(text);
      outputEl.textContent = JSON.stringify(json, null, 2);
      return json;
    } catch {
      outputEl.textContent = text;
      return null;
    }
  } catch (err) {
    statusPill.textContent = `Error: ${err.message}`;
    statusPill.className = "status-pill err";
    outputEl.textContent = String(err);
    return null;
  }
}

document.getElementById("btn-list").addEventListener("click", () => {
  run("GET /show", "/api/v1/appointments/show", { cache: "no-store" });
});

document.getElementById("btn-create").addEventListener("click", async () => {
  const data = await run("POST /create", "/api/v1/appointments/create", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ date: dateEl.value, patientName: nameEl.value.trim() })
  });
  if (data?.id !== undefined) idEl.value = String(data.id);
});

document.getElementById("btn-patch").addEventListener("click", () => {
  const id = encodeURIComponent(idEl.value.trim());
  run("PATCH /update", `/api/v1/appointments/update?id=${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ patientName: nameEl.value.trim() })
  });
});

document.getElementById("btn-delete").addEventListener("click", () => {
  const id = encodeURIComponent(idEl.value.trim());
  run("DELETE /delete", `/api/v1/appointments/delete?id=${id}`, { method: "DELETE" });
});

document.getElementById("btn-override-json").addEventListener("click", () => {
  const id = encodeURIComponent(idEl.value.trim() || "1");
  run("POST JSON + _method", `/api/v1/appointments/update?id=${id}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ _method: "PATCH", patientName: "Ignored on JSON" })
  });
});
