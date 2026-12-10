export const displayState = {
  socket: null,
  oid: "",
  huid: null,
  doctorInviteUrl: "",
  activeCall: null,
  voiceEnabled: true,
  audioCtx: null,
  audioCache: {}
};

export function resetDisplaySession() {
  displayState.oid = "";
  displayState.huid = null;
  displayState.doctorInviteUrl = "";
}
