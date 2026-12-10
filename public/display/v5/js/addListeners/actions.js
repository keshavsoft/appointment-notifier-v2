import { displayState } from "../state/store.js";
import { emitSocketMessage } from "../socket/emit.js";
import { copyButtonText } from "../business/copyText.js";
import { unlockDisplayAudio } from "../business/audio.js";
import { openRegistrationModal, closeRegistrationModal } from "../dom/modalView.js";
import { updateVoiceButton } from "../dom/voiceButton.js";

export const actions = {
  openRegistrationModal() {
    openRegistrationModal();
  },

  closeRegistrationModal() {
    closeRegistrationModal();
  },

  newDisplayIdentity() {
    emitSocketMessage({ type: "display.retire" });
  },

  copyDoctorUrl(event, matchElement) {
    const button = matchElement || event.target.closest("#btnCopyUrl");
    copyButtonText(button, displayState.doctorInviteUrl, "URL Copied ✓");
  },

  copyOid(event, matchElement) {
    const button = matchElement || event.target.closest("#btnCopyOid");
    copyButtonText(button, displayState.oid, "OID Copied ✓");
  },

  copySetupJson(event, matchElement) {
    const button = matchElement || event.target.closest("#btnCopySetup");
    const setup = JSON.stringify({ type: "doctor.display.select", displayOid: displayState.oid }, null, 2);
    copyButtonText(button, setup, "JSON Copied ✓");
  },

  toggleVoice() {
    if (!displayState.audioUnlocked) {
      displayState.voiceEnabled = true;
      unlockDisplayAudio();
      updateVoiceButton(true, displayState.audioUnlocked);
      return;
    }

    displayState.voiceEnabled = !displayState.voiceEnabled;
    updateVoiceButton(displayState.voiceEnabled, displayState.audioUnlocked);
    unlockDisplayAudio();
  }
};

export default actions;
