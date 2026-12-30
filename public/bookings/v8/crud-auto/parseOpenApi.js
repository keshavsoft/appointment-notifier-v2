const SCHEMA_REF_PREFIX = "#/components/schemas/";
const DATE_PATTERN = /\^\\d\{4\}-\\d\{2\}-\\d\{2\}\$/;

function resolveSchema(spec, schema) {
  if (!schema || typeof schema !== "object") return null;
  if (typeof schema.$ref !== "string") return schema;
  if (!schema.$ref.startsWith(SCHEMA_REF_PREFIX)) return null;
  return spec.components?.schemas?.[schema.$ref.slice(SCHEMA_REF_PREFIX.length)] ?? null;
}

function inferInputType(name, schema) {
  if (schema.format === "email") return "email";
  if (schema.format === "date" || (typeof schema.pattern === "string" && DATE_PATTERN.test(schema.pattern))) {
    return "date";
  }
  if (/mobile|phone|tel/i.test(name)) return "tel";
  if (schema.type === "integer" || schema.type === "number") return "number";
  return "text";
}

function extractEndpoints(spec, resource) {
  const endpoints = {};
  for (const [routePath, pathItem] of Object.entries(spec.paths ?? {})) {
    for (const [rawMethod, operation] of Object.entries(pathItem ?? {})) {
      const method = rawMethod.toUpperCase();
      if (!["GET", "POST", "PUT", "PATCH", "DELETE"].includes(method)) continue;
      const tag = operation?.tags?.[0];
      if (resource && tag && tag !== resource) continue;
      if (!endpoints[method]) {
        endpoints[method] = { path: routePath, operation };
      }
    }
  }
  return endpoints;
}

function extractFields(spec, endpoints) {
  const createOp = endpoints.POST?.operation ?? endpoints.PUT?.operation ?? endpoints.PATCH?.operation;
  const rawSchema = createOp?.requestBody?.content?.["application/json"]?.schema;
  const schema = resolveSchema(spec, rawSchema);
  if (!schema || typeof schema.properties !== "object") return [];

  const required = new Set(Array.isArray(schema.required) ? schema.required : []);
  return Object.entries(schema.properties).map(([name, rawProp]) => {
    const prop = resolveSchema(spec, rawProp) ?? {};
    return {
      name,
      label: name,
      type: inferInputType(name, prop),
      required: required.has(name),
      minLength: typeof prop.minLength === "number" ? prop.minLength : undefined,
      maxLength: typeof prop.maxLength === "number" ? prop.maxLength : undefined,
      pattern: typeof prop.pattern === "string" ? prop.pattern : undefined
    };
  });
}

export function parseOpenApi(spec, resource) {
  const endpoints = extractEndpoints(spec, resource);
  const fields = extractFields(spec, endpoints);
  const columns = fields.map((field) => ({
    columnName: field.name,
    label: field.label,
    type: field.type
  }));

  return {
    title: spec.info?.title || resource || "CRUD",
    resource,
    endpoints,
    fields,
    columns
  };
}
