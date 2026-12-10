import { handleDisplayReady } from "./handlers/displayReady.js";
import { handleDisplayToken } from "./handlers/displayToken.js";
import { handleDisplayRetired } from "./handlers/displayRetired.js";
import { handleDisplayDoctorConnected } from "./handlers/displayDoctorConnected.js";

const messageHandlers = {
  "display.ready": handleDisplayReady,
  "display.doctor.opened": handleDisplayDoctorConnected,
  "display.doctor.selected": handleDisplayDoctorConnected,
  "display.token": handleDisplayToken,
  "display.retired": handleDisplayRetired
};

export function onSocketMessage(message) {
  if (!message || typeof message !== "object") return;
  const handler = messageHandlers[message.type];
  if (handler) handler(message);
}
