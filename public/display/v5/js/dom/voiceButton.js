export function updateVoiceButton(isEnabled, audioUnlocked = true) {
  const button = document.getElementById("voiceToggle");
  if (!button) return;

  if (!audioUnlocked) {
    button.textContent = "🔊 ఆడియో ప్రారంభించండి";
    button.title = "తర్వాతి టోకెన్లకు శబ్దం వినిపించడానికి ఒకసారి నొక్కండి";
    return;
  }

  button.textContent = isEnabled ? "🔊 వాయిస్ ఆన్" : "🔇 వాయిస్ ఆఫ్";
  button.title = isEnabled ? "టోకెన్ వాయిస్ ఆన్‌లో ఉంది" : "టోకెన్ వాయిస్ ఆఫ్‌లో ఉంది";
}
