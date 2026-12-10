import { getActiveConnection, getConnection } from "../registry.js";
import { send, sendError } from "../utils/send.js";

export function sendDoctorToken(message, socket, options = {}) {
  const doctor = getActiveConnection(socket, ["doctor"]);
  if (!doctor) return sendError(socket, "doctor.initialize.required", "Initialize Doctor first.");
  if (message.data === undefined) return sendError(socket, "message.data.required", "Provide token data.");

  const display = (options.getConnection || getConnection)(doctor.displayOid);
  if (!display || display.role !== "display" || !display.socket?.connected) {
    return sendError(socket, "display.not.available", "Select an online Display before sending a token.");
  }

  const delivered = send(display.socket, {
    type: "display.token",
    displayHuid: display.huid,
    data: message.data,
    sentAt: new Date().toISOString()
  });
  return send(socket, {
    type: "doctor.token.result",
    delivered,
    displayHuid: display.huid
  });
}
