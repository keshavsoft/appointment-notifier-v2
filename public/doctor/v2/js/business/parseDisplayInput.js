export function parseDisplayInput(rawValue) {
  const trimmed = String(rawValue || "").trim();
  if (!trimmed) return null;
  const numberMatch = trimmed.match(/^(?:display\s*)?#?\s*(\d+)$/i);
  if (numberMatch) {
    const displayHuid = Number(numberMatch[1]);
    return Number.isSafeInteger(displayHuid) && displayHuid > 0 ? { displayHuid } : null;
  }
  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed);
      const displayOid = String(parsed?.displayOid || parsed?.oid || "").trim();
      if (displayOid) return { displayOid };
      const displayHuid = Number(parsed?.displayHuid ?? parsed?.huid);
      if (Number.isSafeInteger(displayHuid) && displayHuid > 0) return { displayHuid };
    } catch { return null; }
  }
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      const displayOid = String(url.searchParams.get("oid") || url.searchParams.get("displayOid") || "").trim();
      if (displayOid) return { displayOid };
      const displayHuid = Number(url.searchParams.get("displayHuid"));
      if (Number.isSafeInteger(displayHuid) && displayHuid > 0) return { displayHuid };
      return null;
    } catch { return null; }
  }
  return { displayOid: trimmed };
}
