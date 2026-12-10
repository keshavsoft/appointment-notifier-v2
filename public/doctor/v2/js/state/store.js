import { getSavedTargetOid } from "../storage/oidStorage.js";

const params = new URLSearchParams(location.search);
const initialUrlOid = String(params.get("displayOid") || params.get("oid") || "").trim();

export const doctorState = {
  socket: null,
  doctorReady: false,
  initialUrlOid,
  targetOid: initialUrlOid || getSavedTargetOid(),
  displayOid: null,
  displayHuid: null,
  currentDigits: "",
  lastSentNumber: 0,
  pendingSentNumber: "",
  activeCall: null
};

export function resetDoctorSession() {
  doctorState.doctorReady = false;
  doctorState.displayOid = null;
  doctorState.displayHuid = null;
}
