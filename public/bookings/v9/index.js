const SHOW_URL = "/api/v1/appointments/show";
const UPDATE_ACTION = "/api/v1/appointments/form/update";
const DELETE_ACTION = "/api/v1/appointments/form/delete";

const createDateInput = document.getElementById("create-date");
const refreshBtn = document.getElementById("refresh-btn");
const statusMsg = document.getElementById("status-msg");
const listEl = document.getElementById("appointments-list");

function setTomorrowDate() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const yyyy = tomorrow.getFullYear();
  const mm = String(tomorrow.getMonth() + 1).padStart(2, "0");
  const dd = String(tomorrow.getDate()).padStart(2, "0");
  createDateInput.value = `${yyyy}-${mm}-${dd}`;
}

function el(tag, className = "", text = "") {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== "") node.textContent = text;
  return node;
}

function createHiddenInput(name, value) {
  const input = document.createElement("input");
  input.type = "hidden";
  input.name = name;
  input.value = value;
  return input;
}

function createField({ id, name, label, type, value, required = false, minLength, maxLength, pattern, helpText, autocomplete, inputMode }) {
  const group = el("div", "field-group");
  const labelEl = el("label", "", required ? `${label} *` : label);
  labelEl.htmlFor = id;

  const input = document.createElement("input");
  input.type = type;
  input.className = "form-control";
  input.id = id;
  input.name = name;
  input.value = value ?? "";
  if (required) input.required = true;
  if (minLength !== undefined) input.minLength = minLength;
  if (maxLength !== undefined) input.maxLength = maxLength;
  if (pattern) input.pattern = pattern;
  if (autocomplete) input.autocomplete = autocomplete;
  if (inputMode) input.inputMode = inputMode;

  group.append(labelEl, input);

  if (helpText) {
    const helpId = `${id}-help`;
    input.setAttribute("aria-describedby", helpId);
    group.append(el("div", "form-text", helpText));
    group.lastElementChild.id = helpId;
  }

  return group;
}

function buildAttachmentSummary(attachment) {
  if (!attachment || typeof attachment !== "object") return null;
  const wrap = el("div", "alert alert-light border py-2 px-3 small mb-3 d-flex justify-content-between align-items-center flex-wrap gap-2");
  const sizeText = typeof attachment.size === "number" ? `${attachment.size} bytes` : "";
  const label = el("span", "", `Attached: ${attachment.filename || "file"}${sizeText ? ` (${sizeText})` : ""}`);
  wrap.append(label);

  if (typeof attachment.url === "string" && attachment.url.startsWith("/")) {
    const link = el("a", "btn btn-sm btn-outline-secondary", "Open file");
    link.href = attachment.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    wrap.append(link);
  } else if (typeof attachment.data === "string") {
    wrap.append(el("span", "badge text-bg-secondary", "Stored as inline base64"));
  }
  return wrap;
}

function buildBookingCard(row) {
  const idStr = String(row.id);
  const headingId = `booking-heading-${idStr}`;

  const card = el("article", "card shadow-sm border-0");
  const body = el("div", "card-body p-4");

  const topRow = el("div", "d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3");
  const heading = el("h3", "h6 fw-bold mb-0", `${row.patientName} — ID ${idStr}`);
  heading.id = headingId;
  const endpointTag = el("code", "small text-secondary", `POST ?id=${idStr} (_method)`);
  topRow.append(heading, endpointTag);

  const attachmentSummary = buildAttachmentSummary(row.attachment);

  const updateForm = document.createElement("form");
  updateForm.method = "POST";
  updateForm.enctype = "multipart/form-data";
  updateForm.action = `${UPDATE_ACTION}?id=${encodeURIComponent(idStr)}`;
  updateForm.setAttribute("aria-labelledby", headingId);

  updateForm.append(
    createHiddenInput("_method", "PATCH"),
    createField({
      id: `date-${idStr}`,
      name: "date",
      label: "Date",
      type: "date",
      value: row.date ?? "",
      required: true,
      helpText: "Format: YYYY-MM-DD."
    }),
    createField({
      id: `name-${idStr}`,
      name: "patientName",
      label: "Patient name",
      type: "text",
      value: row.patientName ?? "",
      required: true,
      minLength: 1,
      autocomplete: "name"
    }),
    createField({
      id: `mobile-${idStr}`,
      name: "mobile",
      label: "Mobile number (optional)",
      type: "tel",
      value: row.mobile ?? "",
      minLength: 7,
      maxLength: 15,
      pattern: "[0-9+\\-\\s]+",
      autocomplete: "tel",
      inputMode: "tel",
      helpText: "7–15 characters. Leave unchanged or enter a new number."
    }),
    createField({
      id: `attachment-${idStr}`,
      name: "attachment",
      label: row.attachment ? "Replace attachment (optional)" : "Add attachment (optional)",
      type: "file",
      value: "",
      helpText: "Leave empty to keep the existing attachment."
    })
  );

  const updateActions = el("div", "d-flex justify-content-end");
  const updateBtn = el("button", "btn btn-primary btn-touch px-4", "Update (PATCH)");
  updateBtn.type = "submit";
  updateActions.append(updateBtn);
  updateForm.append(updateActions);

  const divider = el("hr", "my-3");

  // Sibling form (never nested) for native POST -> DELETE override.
  const deleteForm = document.createElement("form");
  deleteForm.method = "POST";
  deleteForm.action = `${DELETE_ACTION}?id=${encodeURIComponent(idStr)}`;
  deleteForm.setAttribute("aria-label", `Delete booking ${idStr}`);

  const deleteRow = el("div", "d-flex justify-content-between align-items-center flex-wrap gap-2");
  const deleteHint = el("span", "small text-secondary", "Sends POST with hidden _method=DELETE.");
  const deleteBtn = el("button", "btn btn-outline-danger btn-touch px-4", "Delete (DELETE)");
  deleteBtn.type = "submit";
  deleteRow.append(deleteHint, deleteBtn);

  deleteForm.append(createHiddenInput("_method", "DELETE"), deleteRow);

  body.append(topRow);
  if (attachmentSummary) body.append(attachmentSummary);
  body.append(updateForm, divider, deleteForm);
  card.append(body);
  return card;
}

async function loadAppointments() {
  statusMsg.textContent = "Loading appointments…";
  statusMsg.className = "text-secondary small mb-3";
  listEl.textContent = "";

  try {
    const response = await fetch(SHOW_URL, { cache: "no-store" });
    if (!response.ok) throw new Error(`Failed to load appointments (HTTP ${response.status})`);
    const rows = await response.json();

    if (!Array.isArray(rows) || rows.length === 0) {
      statusMsg.textContent = "No appointments yet. Submit the Create form above to test POST → 303.";
      return;
    }

    statusMsg.textContent = `Showing ${rows.length} appointment${rows.length === 1 ? "" : "s"}.`;
    for (const row of rows) {
      listEl.append(buildBookingCard(row));
    }
  } catch (err) {
    statusMsg.textContent = err?.message || "Could not load appointments.";
    statusMsg.className = "alert alert-danger py-2 mb-3";
  }
}

setTomorrowDate();
refreshBtn.addEventListener("click", loadAppointments);
loadAppointments();
