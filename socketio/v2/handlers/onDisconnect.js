import { removeConnection } from "../registry.js";

export function onDisconnect(socket) {
  removeConnection(socket);
}
