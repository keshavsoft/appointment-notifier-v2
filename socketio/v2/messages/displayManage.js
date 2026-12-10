import { getActiveConnection, removeConnection } from "../registry.js";
import { defaultDisplayStore } from "../storage/displayStore.js";
import { send, sendError } from "../utils/send.js";

export function retireDisplay(socket, options = {}) {
  const display = getActiveConnection(socket, ["display"]);
  if (!display) return sendError(socket, "display.initialize.required", "Initialize Display first.");

  const store = options.store || defaultDisplayStore;
  store.deleteDisplay(display.oid);
  removeConnection(socket);
  socket.data.oid = null;

  return send(socket, {
    type: "display.retired",
    oid: display.oid,
    huid: display.huid
  });
}
