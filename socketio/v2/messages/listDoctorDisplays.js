import { getActiveConnection, getConnection } from "../registry.js";
import { defaultDisplayStore } from "../storage/displayStore.js";
import { send, sendError } from "../utils/send.js";

export function listDoctorDisplays(socket, options = {}) {
  const doctor = getActiveConnection(socket, ["doctor"]);
  if (!doctor) return sendError(socket, "doctor.initialize.required", "Initialize Doctor first.");

  const store = options.store || defaultDisplayStore;
  const findConnection = options.getConnection || getConnection;
  const displays = store.listDisplays()
    .map((record) => {
      const live = findConnection(record.oid);
      if (!live || live.role !== "display" || !live.socket?.connected) return null;
      return {
        displayOid: record.oid,
        displayHuid: record.huid,
        isSelected: doctor.displayOid === record.oid,
        status: doctor.displayOid === record.oid ? "selected" : "available"
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.displayHuid - b.displayHuid);

  return send(socket, {
    type: "doctor.displays.list.result",
    displays,
    requestedBy: doctor.huid,
    generatedAt: new Date().toISOString()
  });
}
