import { Server } from "socket.io";
import { dispatchMessage } from "./core/messageDispatcher.js";
import { onDisconnect } from "./handlers/onDisconnect.js";
import { defaultDisplayStore } from "./storage/displayStore.js";

export function attachSocketIoServer(httpServer, options = {}) {
  const io = new Server(httpServer, {
    path: options.path || "/socket.io",
    serveClient: true,
    ...(options.cors ? { cors: options.cors } : {})
  });

  const store = options.store || defaultDisplayStore;
  const serverOptions = { ...options, store };

  io.on("connection", (socket) => {
    socket.on("message", (message) => {
      try {
        dispatchMessage(message, socket, serverOptions);
      } catch (error) {
        socket.emit("message", {
          type: "system.error",
          code: "server.message.failed",
          message: error instanceof Error ? error.message : "Unexpected server error."
        });
      }
    });

    socket.on("disconnect", () => {
      onDisconnect(socket);
    });
  });

  return io;
}
