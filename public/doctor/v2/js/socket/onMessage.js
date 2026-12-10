import { handleDoctorReady } from "./handlers/doctorReady.js";
import { handleDisplaySelected } from "./handlers/displaySelected.js";
import { handleTokenResult } from "./handlers/tokenResult.js";
import { handleSystemError } from "./handlers/systemError.js";

const messageHandlers = {
  "doctor.ready": handleDoctorReady,
  "doctor.display.selected": handleDisplaySelected,
  "doctor.token.result": handleTokenResult,
  "system.error": handleSystemError
};

export function onSocketMessage(message) {
  if (!message || typeof message !== "object") return;
  const handler = messageHandlers[message.type];
  if (handler) handler(message);
}
