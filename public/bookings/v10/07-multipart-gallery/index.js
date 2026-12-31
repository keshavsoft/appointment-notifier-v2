const statusEl = document.getElementById("status");
const galleryEl = document.getElementById("gallery");

function el(tag, className = "", text = "") {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== "") node.textContent = text;
  return node;
}

function addMeta(dl, label, value) {
  dl.append(el("dt", "", label), el("dd", "", value));
}

function isPreviewableImage(contentType = "") {
  return ["image/png", "image/jpeg", "image/gif", "image/webp"].includes(contentType.toLowerCase());
}

function renderCard(row) {
  const file = row.attachment;
  const card = el("article", "card");

  if (typeof file.url === "string" && file.url.startsWith("/") && isPreviewableImage(file.contentType)) {
    const img = document.createElement("img");
    img.src = file.url;
    img.alt = `${file.filename} for ${row.patientName}`;
    img.className = "preview";
    img.loading = "lazy";
    card.append(img);
  }

  card.append(el("h2", "", file.filename || "file"));

  const meta = el("dl", "meta");
  addMeta(meta, "Patient", row.patientName || "—");
  addMeta(meta, "Type", file.contentType || "—");
  addMeta(meta, "Size", `${file.size ?? 0} bytes`);
  addMeta(meta, "Stored as", file.storedAs || "(inline base64)");
  card.append(meta);

  const actions = el("div", "actions");
  if (typeof file.url === "string" && file.url.startsWith("/")) {
    const open = el("a", "btn-open", "Open file");
    open.href = file.url;
    open.target = "_blank";
    open.rel = "noopener noreferrer";
    actions.append(open);
  }
  const replace = el("a", "btn-replace", "Replace");
  replace.href = `../06-multipart-edit-replace/index.html?id=${encodeURIComponent(String(row.id))}`;
  actions.append(replace);

  card.append(actions);
  return card;
}

async function load() {
  galleryEl.textContent = "";
  try {
    const res = await fetch("/api/v1/appointments/show", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = await res.json();
    const withFiles = Array.isArray(rows) ? rows.filter((r) => r.attachment && typeof r.attachment === "object") : [];

    if (withFiles.length === 0) {
      statusEl.textContent = "No attachments yet. Upload a file in Story 05 first.";
      return;
    }

    statusEl.textContent = `Showing ${withFiles.length} attachment${withFiles.length === 1 ? "" : "s"}.`;
    for (const row of withFiles) galleryEl.append(renderCard(row));
  } catch (err) {
    statusEl.textContent = `Could not load attachments: ${err.message}`;
  }
}

load();
