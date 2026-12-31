const statusEl = document.getElementById("status");
const pickerEl = document.getElementById("picker");
const pickerListEl = document.getElementById("picker-list");
const editorEl = document.getElementById("editor");
const currentFileEl = document.getElementById("current-file");
const formEl = document.getElementById("edit-form");
const nameEl = document.getElementById("patientName");

const id = new URLSearchParams(window.location.search).get("id");

async function showPicker() {
  const res = await fetch("/api/v1/appointments/show", { cache: "no-store" });
  const rows = await res.json();
  pickerListEl.textContent = "";
  if (!Array.isArray(rows) || rows.length === 0) {
    statusEl.textContent = "No bookings yet. Create one in Story 05 first.";
    return;
  }
  statusEl.textContent = "Choose a booking to edit or attach/replace its file.";
  pickerEl.hidden = false;
  for (const row of rows) {
    const a = document.createElement("a");
    a.href = `./index.html?id=${encodeURIComponent(String(row.id))}`;
    a.className = "picker-item";
    const fileLabel = row.attachment?.filename ? ` · file: ${row.attachment.filename}` : " · no file";
    a.textContent = `${row.patientName} (ID ${row.id})${fileLabel}`;
    pickerListEl.append(a);
  }
}

async function loadRecord(recordId) {
  const res = await fetch(`/api/v1/appointments/show?id=${encodeURIComponent(recordId)}`, { cache: "no-store" });
  if (!res.ok) {
    statusEl.textContent = `Booking ID ${recordId} not found (HTTP ${res.status}).`;
    return;
  }
  const row = await res.json();
  formEl.action = `/api/v1/appointments/form/update?id=${encodeURIComponent(recordId)}`;
  nameEl.value = row.patientName ?? "";

  currentFileEl.textContent = "";
  if (row.attachment) {
    currentFileEl.hidden = false;
    const text = document.createElement("span");
    text.textContent = `Current file: ${row.attachment.filename} (${row.attachment.size} bytes)`;
    currentFileEl.append(text);
    if (typeof row.attachment.url === "string" && row.attachment.url.startsWith("/")) {
      const link = document.createElement("a");
      link.href = row.attachment.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Open";
      currentFileEl.append(link);
    }
  } else {
    currentFileEl.hidden = true;
  }

  statusEl.textContent = `Editing ID ${recordId} — sends multipart POST ${formEl.getAttribute("action")} with _method=PATCH.`;
  editorEl.hidden = false;
}

if (id) {
  loadRecord(id).catch((err) => { statusEl.textContent = err.message; });
} else {
  showPicker().catch((err) => { statusEl.textContent = err.message; });
}
