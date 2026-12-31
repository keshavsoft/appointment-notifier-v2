const statusEl = document.getElementById("status");
const pickerEl = document.getElementById("picker");
const pickerListEl = document.getElementById("picker-list");
const confirmEl = document.getElementById("confirm");
const summaryEl = document.getElementById("summary");
const formEl = document.getElementById("delete-form");

const id = new URLSearchParams(window.location.search).get("id");

function addPair(dl, key, val) {
  const dt = document.createElement("dt");
  dt.textContent = key;
  const dd = document.createElement("dd");
  dd.textContent = val;
  dl.append(dt, dd);
}

async function showPicker() {
  const res = await fetch("/api/v1/appointments/show", { cache: "no-store" });
  const rows = await res.json();
  pickerListEl.textContent = "";
  if (!Array.isArray(rows) || rows.length === 0) {
    statusEl.textContent = "No bookings found to delete.";
    return;
  }
  statusEl.textContent = "Select a booking to open its delete confirmation form.";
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
  summaryEl.textContent = "";
  addPair(summaryEl, "ID", String(row.id));
  addPair(summaryEl, "Patient", row.patientName || "—");
  addPair(summaryEl, "Date", row.date || "—");
  addPair(summaryEl, "Mobile", row.mobile || "—");
  if (row.attachment?.filename) addPair(summaryEl, "Attachment", row.attachment.filename);

  formEl.action = `/api/v1/appointments/form/delete?id=${encodeURIComponent(recordId)}`;
  statusEl.textContent = `Ready to send POST ${formEl.getAttribute("action")} with _method=DELETE.`;
  confirmEl.hidden = false;
}

if (id) {
  loadRecord(id).catch((err) => { statusEl.textContent = err.message; });
} else {
  showPicker().catch((err) => { statusEl.textContent = err.message; });
}
