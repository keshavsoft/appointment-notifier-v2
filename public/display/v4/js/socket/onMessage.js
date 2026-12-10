import { handleDisplayReady } from "./handlers/displayReady.js";
import { handleDisplayToken } from "./handlers/displayToken.js";
import { handleDisplayRetired } from "./handlers/displayRetired.js";

const messageHandlers = {
  "display.ready": handleDisplayReady,
  "display.token": handleDisplayToken,
  "display.retired": handleDisplayRetired
};

export function onSocketMessage(message) {
  if (!message || typeof message !== "object") return;
  const handler = messageHandlers[message.type];
  if (handler) handler(message);
}
