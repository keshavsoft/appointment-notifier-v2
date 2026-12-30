import { parseOpenApi } from "./parseOpenApi.js";
import { createApiClient } from "./apiClient.js";
import { clearForm, enhanceForm, fillForm, readFormPayload } from "./enhanceForm.js";

function createElement(tag, className = "", text = "") {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function buildShell(root, title, resource, ids) {
  root.textContent = "";

  const header = createElement("div", "d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3");
  const titleWrap = createElement("div");
  titleWrap.append(
    createElement("h1", "h4 mb-0", title),
    createElement("small", "text-secondary", `Auto-generated from /openapi3.json · resource: ${resource}`)
  );
  const actions = createElement("div", "d-flex gap-2");
  const refreshBtn = createElement("button", "btn btn-sm btn-outline-primary", "Refresh");
  refreshBtn.type = "button";
  const v7Link = createElement("a", "btn btn-sm btn-outline-secondary", "Open v7");
  v7Link.href = "../v7/index.html";
  actions.append(refreshBtn, v7Link);
  header.append(titleWrap, actions);

  const statusBox = createElement("div", "alert d-none py-2 mb-3");
  statusBox.setAttribute("role", "alert");

  const formCard = createElement("div", "card shadow-sm border-0 mb-3");
  const formBody = createElement("div", "card-body");
  const formHeading = createElement("div", "d-flex justify-content-between align-items-center mb-2");
  const formTitle = createElement("h2", "h6 mb-0", "Create");
  const modeBadge = createElement("span", "badge text-bg-secondary", "New record");
  formHeading.append(formTitle, modeBadge);
  const formHost = createElement("div");
  formHost.id = ids.form;
  formBody.append(formHeading, formHost);
  formCard.append(formBody);

  const detailCard = createElement("div", "card border-primary-subtle shadow-sm mb-3 d-none");
  const detailBody = createElement("div", "card-body");
  const detailHead = createElement("div", "d-flex justify-content-between align-items-center mb-2");
  const detailTitle = createElement("h2", "h6 mb-0", "Selected Record");
  const closeDetailBtn = createElement("button", "btn btn-sm btn-outline-secondary", "Close");
  closeDetailBtn.type = "button";
  detailHead.append(detailTitle, closeDetailBtn);
  const detailPre = createElement("pre", "bg-dark text-light rounded p-2 mb-0 small");
  detailBody.append(detailHead, detailPre);
  detailCard.append(detailBody);

  const tableCard = createElement("div", "card shadow-sm border-0");
  const tableBody = createElement("div", "card-body");
  const tableHost = createElement("div");
  tableHost.id = ids.table;
  tableBody.append(tableHost);
  tableCard.append(tableBody);

  root.append(header, statusBox, formCard, detailCard, tableCard);

  return { refreshBtn, statusBox, formTitle, modeBadge, formHost, detailCard, detailPre, closeDetailBtn, tableHost };
}

export async function mountCrud({ openapiUrl = "/openapi3.json", resource, containerId = "crud-root" } = {}) {
  const root = document.getElementById(containerId);
  if (!root) throw new Error(`Container #${containerId} not found`);

  const TableClass = window.ks?.jsonToDom?.table?.class?.Table;
  const FormClass = window.ks?.jsonToDom?.form?.class?.Form;
  if (!TableClass) throw new Error("json-to-dom-table v22 bundle not loaded on window.ks");
  if (!FormClass) throw new Error("json-to-dom-form v14 bundle not loaded on window.ks");

  const specResponse = await fetch(openapiUrl);
  if (!specResponse.ok) throw new Error(`Failed to load ${openapiUrl} (HTTP ${specResponse.status})`);
  const spec = await specResponse.json();
  const model = parseOpenApi(spec, resource);
  const api = createApiClient(model.endpoints);

  const ids = {
    form: `${containerId}-form`,
    table: `${containerId}-table`
  };
  const ui = buildShell(root, model.title, model.resource, ids);

  let editingId = null;
  let tableInstance = null;

  const setStatus = (kind, message) => {
    ui.statusBox.className = `alert alert-${kind} py-2 mb-3`;
    ui.statusBox.textContent = message;
  };

  const showDetail = (record) => {
    ui.detailPre.textContent = JSON.stringify(record, null, 2);
    ui.detailCard.classList.remove("d-none");
  };

  ui.closeDetailBtn.addEventListener("click", () => ui.detailCard.classList.add("d-none"));

  // 1. Mount Form using json-to-dom-form v14 (enhanced with OpenAPI field rules).
  const formInstance = new FormClass({ columns: model.columns, data: {} });
  formInstance.render({ targetContainerId: ids.form, type: "simple", autoHookEvents: false });

  const formElement = ui.formHost.querySelector("form");
  const submitBtn = ui.formHost.querySelector('#form-simple-submit-button-id, button[type="submit"]');
  const resetBtn = ui.formHost.querySelector('#form-simple-reset-button-id, button[type="reset"], .ks-btn-cancel');

  if (formElement?.id) {
    if (submitBtn && !formElement.contains(submitBtn)) submitBtn.setAttribute("form", formElement.id);
    if (resetBtn && !formElement.contains(resetBtn)) resetBtn.setAttribute("form", formElement.id);
  }

  enhanceForm(formElement, model.fields);

  const setCreateMode = (targetForm) => {
    editingId = null;
    ui.formTitle.textContent = "Create";
    ui.modeBadge.className = "badge text-bg-secondary";
    ui.modeBadge.textContent = "New record";
    if (submitBtn) submitBtn.textContent = "Submit";
    clearForm(targetForm);
  };

  const setEditMode = (targetForm, record) => {
    editingId = record.id;
    ui.formTitle.textContent = "Edit";
    ui.modeBadge.className = "badge text-bg-warning";
    ui.modeBadge.textContent = `Editing ID ${record.id}`;
    if (submitBtn) submitBtn.textContent = "Update";
    fillForm(targetForm, model.fields, record);
    targetForm.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
  };

  const refreshTable = async () => {
    const rows = await api.list();
    if (!tableInstance) {
      tableInstance = new TableClass({
        data: rows,
        columns: model.columns,
        options: {
          search: { showLabel: true, showHelper: true, showInput: true },
          options: {
            showButton: Boolean(model.endpoints.GET),
            showEditButton: Boolean(model.endpoints.PATCH || model.endpoints.PUT),
            showDeleteButton: Boolean(model.endpoints.DELETE)
          },
          serial: true
        },
        actions: {
          onShow: async ({ record }) => {
            try {
              const fresh = record?.id !== undefined ? await api.readById(record.id) : record;
              showDetail(fresh);
              setStatus("info", `Loaded record ID ${record?.id ?? ""}`);
            } catch (err) {
              setStatus("danger", err.message);
            }
          },
          onEdit: ({ record }) => {
            if (record?.id === undefined) {
              setStatus("danger", "Cannot edit a record without an id.");
              return;
            }
            setEditMode(formElement, record);
            setStatus("warning", `Editing ID ${record.id} — update fields and submit.`);
          },
          onDelete: ({ record }) => {
            if (record?.id === undefined) {
              setStatus("danger", "Cannot delete a record without an id.");
              return false;
            }
            // Server-first delete: return false to stop optimistic splice until 204 returns.
            api.remove(record.id)
              .then(async () => {
                if (editingId === record.id) setCreateMode(formElement);
                ui.detailCard.classList.add("d-none");
                await refreshTable();
                setStatus("success", `Deleted ID ${record.id}`);
              })
              .catch((err) => setStatus("danger", err.message));
            return false;
          }
        }
      });
      tableInstance.render({ targetContainerId: ids.table, type: "simple" });
      return rows;
    }

    tableInstance.data = rows;
    tableInstance.state = rows;
    tableInstance.repaintBody({ data: rows });
    return rows;
  };

  if (formElement) {
    formElement.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const payload = readFormPayload(formElement, model.fields);
        if (editingId !== null) {
          const updated = await api.update(editingId, payload);
          setCreateMode(formElement);
          await refreshTable();
          setStatus("success", `Updated ID ${updated.id}`);
        } else {
          const created = await api.create(payload);
          setCreateMode(formElement);
          await refreshTable();
          setStatus("success", `Created ID ${created.id}`);
        }
      } catch (err) {
        setStatus("danger", err.message);
      }
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", (event) => {
        event.preventDefault();
        setCreateMode(formElement);
        setStatus("secondary", "Cleared form.");
      });
    }
  }

  ui.refreshBtn.addEventListener("click", async () => {
    try {
      const rows = await refreshTable();
      setStatus("info", `Refreshed (${rows.length} records).`);
    } catch (err) {
      setStatus("danger", err.message);
    }
  });

  await refreshTable();
  return { model, api, refreshTable };
}
