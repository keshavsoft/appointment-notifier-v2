import { initializeDoctor } from "../messages/initialize.js";
import { doctorSelectDisplay } from "../messages/doctorSelectDisplay.js";
import { listDoctorDisplays } from "../messages/listDoctorDisplays.js";
import { sendDoctorToken } from "../messages/doctorToken.js";

export const registerDoctor = (socket, options) => initializeDoctor(socket, options);
export const selectDoctorDisplay = (message, socket, options) => doctorSelectDisplay(message, socket, options);
export const listDisplaysForDoctor = (socket, options) => listDoctorDisplays(socket, options);
export const sendTokenToDisplay = (message, socket, options) => sendDoctorToken(message, socket, options);
