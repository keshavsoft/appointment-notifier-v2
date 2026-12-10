import { displayState } from "../state/store.js";
import { updateVoiceButton } from "../dom/voiceButton.js";

const backupAudio = document.getElementById("backupAudio");
let audioUnlockPromise = null;

function createAudioContext() {
  if (!displayState.audioCtx) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    displayState.audioCtx = Audio ? new Audio() : null;
  }
  return displayState.audioCtx;
}

function getAudioUrl(file) {
  return `/audio/te/${file}`;
}

function playSequence(urls) {
  if (!urls?.length || !displayState.voiceEnabled || !displayState.audioUnlocked) return;

  const ctx = displayState.audioCtx;
  let index = 0;

  function playNext() {
    if (index >= urls.length) return;

    const url = urls[index++];

    if (ctx && ctx.state !== "closed") {
      if (displayState.audioCache[url]) {
        const source = ctx.createBufferSource();
        source.buffer = displayState.audioCache[url];
        source.connect(ctx.destination);
        source.onended = playNext;
        source.start(0);
        return;
      }

      fetch(url)
        .then((response) => response.arrayBuffer())
        .then((buffer) => ctx.decodeAudioData(buffer))
        .then((decoded) => {
          displayState.audioCache[url] = decoded;
          const source = ctx.createBufferSource();
          source.buffer = decoded;
          source.connect(ctx.destination);
          source.onended = playNext;
          source.start(0);
        })
        .catch(playNext);
      return;
    }

    if (!backupAudio) return;

    backupAudio.src = url;
    backupAudio.onended = playNext;
    backupAudio.onerror = playNext;
    backupAudio.play().catch(playNext);
  }

  playNext();
}

export function unlockDisplayAudio() {
  if (displayState.audioUnlocked) return Promise.resolve(true);
  if (audioUnlockPromise) return audioUnlockPromise;

  const ctx = createAudioContext();
  if (!ctx) {
    displayState.audioUnlocked = true;
    updateVoiceButton(displayState.voiceEnabled, true);
    return Promise.resolve(true);
  }

  audioUnlockPromise = Promise.resolve(ctx.state === "running" ? undefined : ctx.resume())
    .then(() => {
      displayState.audioUnlocked = ctx.state === "running";
      updateVoiceButton(displayState.voiceEnabled, displayState.audioUnlocked);
      return displayState.audioUnlocked;
    })
    .catch(() => {
      updateVoiceButton(displayState.voiceEnabled, false);
      return false;
    })
    .finally(() => {
      audioUnlockPromise = null;
    });

  return audioUnlockPromise;
}

export function playTokenAudio(numStr) {
  const number = Number(numStr);
  if (!displayState.voiceEnabled || !displayState.audioUnlocked) return;
  if (!Number.isFinite(number) || number < 1 || number > 99) return;

  const file = number <= 10
    ? `${number < 10 ? "0" : ""}${number}.wav`
    : `${number}.mp3`;

  playSequence([getAudioUrl(file)]);
}
