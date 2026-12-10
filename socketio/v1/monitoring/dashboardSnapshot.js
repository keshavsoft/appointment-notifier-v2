import { connections } from "../registry.js";
import { defaultDisplayStore } from "../storage/displayStore.js";

export function createDashboardSnapshot(store = defaultDisplayStore) {
  const liveConnections = [...connections.values()].map((item) => ({
    oid: item.oid,
    huid: item.huid,
    role: item.role,
    displayOid: item.role === "doctor" ? item.displayOid ?? null : null,
    displayHuid: item.role === "doctor" ? item.displayHuid ?? null : null,
    connected: Boolean(item.socket?.connected),
    socketId: item.socket?.id ?? null
  }));
  const displays = store.listDisplays().map((item) => {
    const live = connections.get(item.oid);
    return { ...item, connected: Boolean(live?.socket?.connected), socketId: live?.socket?.id ?? null };
  });
  return {
    generatedAt: new Date().toISOString(),
    counters: {
      liveConnections: liveConnections.length,
      displays: displays.length,
      doctors: liveConnections.filter((item) => item.role === "doctor").length,
      nextHuid: store.peekNextHuid()
    },
    connections: liveConnections,
    displays
  };
}
