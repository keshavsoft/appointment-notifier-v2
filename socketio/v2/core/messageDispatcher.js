import { registerDisplay, retireDisplayConnection } from "../displays/operations.js";
import { registerDoctor, selectDoctorDisplay, listDisplaysForDoctor, sendTokenToDisplay } from "../doctors/operations.js";
import { getActiveConnection } from "../connections/operations.js";
import { sendError } from "../utils/send.js";
import { MESSAGE_TYPES as T } from "../protocol/messageTypes.js";

export function dispatchMessage(message, socket, options = {}) {
  if (!message || typeof message !== "object" || Array.isArray(message)) {
    return sendError(socket, "message.shape.invalid", "Send a JSON object.");
  }

  switch (message.type) {
    case T.DISPLAY_INIT:
    case T.DISPLAY_REGISTER:
      return registerDisplay(socket, message, options);
    case T.DISPLAY_RETIRE:
      return retireDisplayConnection(socket, options);
    case T.DOCTOR_INIT:
      return registerDoctor(socket, message, options);
    case T.DOCTOR_DISPLAYS_LIST:
      return listDisplaysForDoctor(socket, options);
    case T.DOCTOR_DISPLAY_SELECT:
      return selectDoctorDisplay(message, socket, options);
    case T.DOCTOR_TOKEN_SEND:
      return sendTokenToDisplay(message, socket, options);
    default:
      if (!getActiveConnection(socket)) {
        return sendError(socket, "connection.initialize.required", "Initialize this connection first.");
      }
      return sendError(socket, "message.type.unknown", `Unknown message type: ${String(message.type || "")}`);
  }
}
