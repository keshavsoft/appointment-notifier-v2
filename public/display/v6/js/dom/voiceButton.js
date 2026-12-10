export function updateVoiceButton(isEnabled) {
  const button = document.getElementById("voiceToggle");
  if (!button) return;

  button.textContent = isEnabled ? "🔊 వాయిస్ ఆన్" : "🔇 వాయిస్ ఆఫ్";
  button.title = isEnabled ? "టోకెన్ వాయిస్ ఆన్‌లో ఉంది" : "టోకెన్ వాయిస్ ఆఫ్‌లో ఉంది";
}
