import { mountCrud } from "./crud-auto/index.js";

mountCrud({
  openapiUrl: "/openapi3.json",
  resource: "appointments",
  containerId: "crud-root"
}).catch((err) => {
  const root = document.getElementById("crud-root");
  if (root) {
    const alert = document.createElement("div");
    alert.className = "alert alert-danger";
    alert.setAttribute("role", "alert");
    alert.textContent = String(err?.message || err);
    root.replaceChildren(alert);
  }
  console.error(err);
});
