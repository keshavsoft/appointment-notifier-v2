const statusEl = document.getElementById("status");
const pickerEl = document.getElementById("picker");
const pickerListEl = document.getElementById("picker-list");
const editorEl = document.getElementById("editor");
const formEl = document.getElementById("edit-form");
const dateEl = document.getElementById("date");
const nameEl = document.getElementById("patientName");
const mobileEl = document.getElementById("mobile");

const id = new URLSearchParams(window.location.search).get("id");

async function showPicker() {
  const res = await fetch("/api/v1/appointments/show", { cache: "no-store" });
  const rows = await res.json();
  pickerListEl.textContent = "";
  if (!Array.isArray(rows) || rows.length === 0) {
    statusEl.textContent = "No bookings found yet. Create one in Story 01 first.";
    return;
  }
  statusEl.textContent = "Select a booking below to load its edit form.";
  pickerEl.hidden = false;
  for (const row of rows) {
    const a = document.createElement("a");
    a.href = `./index.html?id=${encodeURIComponent(String(row.id))}`;
    a.className = "picker-item";
    a.textContent = `${row.patientName} — ${row.date || "no date"} (ID ${row.id})`;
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
  dateEl.value = row.date ?? "";
  nameEl.value = row.patientName ?? "";
  mobileEl.value = row.mobile ?? "";
  statusEl.textContent = `Editing ID ${recordId} — submit sends POST ${formEl.getAttribute("action")} with _method=PATCH.`;
  editorEl.hidden = false;
}

if (id) {
  loadRecord(id).catch((err) => { statusEl.textContent = err.message; });
} else {
  showPicker().catch((err) => { statusEl.textContent = err.message; });
}
