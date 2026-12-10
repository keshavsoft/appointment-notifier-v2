import { getActiveConnection, getConnection } from "../registry.js";
import { defaultDisplayStore } from "../storage/displayStore.js";
import { send, sendError } from "../utils/send.js";

export function doctorSelectDisplay(message, socket, options = {}) {
  const doctor = getActiveConnection(socket, ["doctor"]);
  if (!doctor) return sendError(socket, "doctor.initialize.required", "Initialize Doctor first.");

  const store = options.store || defaultDisplayStore;
  const displayOid = String(message.displayOid || message.oid || "").trim();
  const requestedHuid = Number(message.displayHuid ?? message.huid);
  const displayRecord = displayOid
    ? store.getDisplay(displayOid)
    : Number.isSafeInteger(requestedHuid) && requestedHuid > 0
      ? store.getDisplayByHuid(requestedHuid)
      : null;
  if (!displayRecord) {
    return sendError(socket, "display.not.found", "Select a registered Display by its UUID or Display number.");
  }

  const findConnection = options.getConnection || getConnection;
  const display = findConnection(displayRecord.oid);
  if (!display || display.role !== "display" || !display.socket?.connected) {
    return sendError(socket, "display.not.available", `Display #${displayRecord.huid} is currently offline.`);
  }

  doctor.displayOid = displayRecord.oid;
  doctor.displayHuid = displayRecord.huid;
  const selected = send(socket, {
    type: "doctor.display.selected",
    displayOid: displayRecord.oid,
    displayHuid: displayRecord.huid
  });
  if (!selected) return false;

  send(display.socket, {
    type: "display.doctor.selected",
    displayOid: displayRecord.oid,
    displayHuid: displayRecord.huid
  });
  return true;
}
