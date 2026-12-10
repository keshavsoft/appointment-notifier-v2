import { doctorState } from "../../state/store.js";
import { saveTargetOid } from "../../storage/oidStorage.js";
import { closeDisplayPicker, setModalError } from "../../dom/modalView.js";
import { updateBadgeView } from "../../dom/badgeView.js";
import { setDisplaySelectionStatus } from "../../dom/statusPills.js";
import { renderDialerView, setFeedbackMessage } from "../../dom/dialerView.js";
import { renderActiveCard } from "../../dom/activeCardView.js";

export function handleDisplaySelected(message) {
  doctorState.displayOid = message.displayOid;
  doctorState.displayHuid = message.displayHuid;
  doctorState.targetOid = message.displayOid || doctorState.targetOid;
  saveTargetOid(doctorState.targetOid);
  const input = document.getElementById("displayIdInput");
  if (input) input.value = doctorState.targetOid;

  closeDisplayPicker();
  setModalError("");
  updateBadgeView();
  setDisplaySelectionStatus(`Display #${message.displayHuid} selected`, true);
  setFeedbackMessage(`Display #${message.displayHuid} is ready for tokens`);
  renderDialerView();
  renderActiveCard();
}
