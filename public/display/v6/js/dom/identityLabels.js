import { displayState } from "../state/store.js";

export function updateIdentityLabels() {
  const badgeKeyText = document.getElementById("badgeKeyText");
  const metaDisplayVal = document.getElementById("metaDisplayVal");
  const registrationDisplayId = document.getElementById("registrationDisplayId");

  if (!displayState.huid) {
    if (badgeKeyText) badgeKeyText.textContent = "కనెక్ట్ అవుతోంది";
    if (metaDisplayVal) metaDisplayVal.textContent = "--";
    if (registrationDisplayId) registrationDisplayId.textContent = "--";
    return;
  }

  const label = `#${displayState.huid}`;
  if (badgeKeyText) badgeKeyText.textContent = label;
  if (metaDisplayVal) metaDisplayVal.textContent = label;
  if (registrationDisplayId) registrationDisplayId.textContent = label;
}
