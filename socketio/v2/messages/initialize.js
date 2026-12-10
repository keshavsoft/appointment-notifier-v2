import { initializeClient } from "../connections/registerConnection.js";
import { getConnection } from "../registry.js";
import { send, sendError } from "../utils/send.js";

export function initializeDisplay(socket, message = {}, options = {}) {
  const requestedOid = String(message?.uuid || message?.oid || "").trim();
  const result = initializeClient(socket, "display", { ...options, oid: requestedOid });
  if (result?.error) return sendError(socket, result.error, result.message);
  return result;
}

export function initializeDoctor(socket, options = {}, message = {}) {
  const result = initializeClient(socket, "doctor", options);
  if (result?.error) return sendError(socket, result.error, result.message);

  const targetDisplayOid = String(message?.targetDisplayOid || "").trim();
  const display = targetDisplayOid && getConnection(targetDisplayOid);
  if (display?.role === "display" && display.socket?.connected) {
    send(display.socket, {
      type: "display.doctor.opened",
      displayOid: display.oid,
      displayHuid: display.huid
    });
  }

  return result;
}
