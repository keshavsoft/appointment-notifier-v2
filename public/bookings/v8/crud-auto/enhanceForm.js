export function enhanceForm(formElement, fields) {
  if (!formElement) return;

  for (const field of fields) {
    const input = formElement.querySelector(`[name="${field.name}"]`);
    if (!input) continue;

    input.type = field.type;
    input.required = field.required;
    if (field.minLength !== undefined) input.minLength = field.minLength;
    if (field.maxLength !== undefined) input.maxLength = field.maxLength;
    if (field.pattern) input.pattern = field.pattern;
    if (!input.placeholder) input.placeholder = `Enter ${field.name}`;
  }
}

export function readFormPayload(formElement, fields) {
  const payload = {};
  const formData = new FormData(formElement);

  for (const field of fields) {
    const raw = formData.get(field.name);
    const value = typeof raw === "string" ? raw.trim() : "";
    if (value === "" && !field.required) continue;
    payload[field.name] = value;
  }

  return payload;
}

export function fillForm(formElement, fields, record = {}) {
  for (const field of fields) {
    const input = formElement.querySelector(`[name="${field.name}"]`);
    if (!input) continue;
    input.value = record?.[field.name] ?? "";
  }
}

export function clearForm(formElement) {
  formElement?.reset?.();
  for (const input of formElement?.querySelectorAll("input, select, textarea") ?? []) {
    if (input.type === "checkbox" || input.type === "radio") input.checked = false;
    else input.value = "";
  }
}
