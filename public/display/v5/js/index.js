import initAddListeners from "./addListeners/index.js";
import { connectDisplaySocket } from "./socket/connect.js";
import { renderTokenView } from "./dom/tokenView.js";
import { unlockDisplayAudio } from "./business/audio.js";
import { displayState } from "./state/store.js";
import { updateVoiceButton } from "./dom/voiceButton.js";

async function start() {
  updateVoiceButton(displayState.voiceEnabled, displayState.audioUnlocked);
  window.addEventListener("click", unlockDisplayAudio, { passive: true });
  window.addEventListener("keydown", unlockDisplayAudio, { passive: true });

  setInterval(renderTokenView, 1000);
  renderTokenView();

  // Start the socket independently of optional UI-binding setup.
  connectDisplaySocket();

  try {
    await initAddListeners(document.body);
  } catch (error) {
    console.error("[V2 Display] Event bindings could not be initialized:", error);
  };
};

start();
