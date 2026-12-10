import { doctorState } from "../state/store.js";

export function updateBadgeView() {
  const displayValue = document.getElementById("displayValue");

  if (doctorState.displayOid && doctorState.displayHuid) {
    if (displayValue) displayValue.textContent = `#${doctorState.displayHuid}`;
    return;
  }

  if (displayValue) displayValue.textContent = "—";
}
