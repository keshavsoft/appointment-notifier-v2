export const displayState = {
  socket: null,
  oid: "",
  huid: null,
  doctorInviteUrl: "",
  activeCall: null,
  voiceEnabled: true,
  audioCtx: null,
  audioUnlocked: false,
  audioCache: {}
};

export function resetDisplaySession() {
  displayState.oid = "";
  displayState.huid = null;
  displayState.doctorInviteUrl = "";
}
