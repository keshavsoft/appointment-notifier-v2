import { displayState } from "../state/store.js";

export function emitSocketMessage(payload) {
  if (!displayState.socket?.connected) return false;
  displayState.socket.emit("message", payload);
  return true;
}
