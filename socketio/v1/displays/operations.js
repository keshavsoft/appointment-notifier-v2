import { initializeDisplay } from "../messages/initialize.js";
import { retireDisplay } from "../messages/displayManage.js";

export const registerDisplay = (socket, message, options) => initializeDisplay(socket, message, options);
export const retireDisplayConnection = (socket, options) => retireDisplay(socket, options);
