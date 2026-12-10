import { doctorState } from "../../state/store.js";
import { setDisplaySelectionStatus } from "../../dom/statusPills.js";
import { updateBadgeView } from "../../dom/badgeView.js";
import { renderDialerView, setFeedbackMessage } from "../../dom/dialerView.js";
import { renderActiveCard } from "../../dom/activeCardView.js";
import { openDisplayPicker, setModalError } from "../../dom/modalView.js";
import { requestAvailableDisplays } from "../../business/displayPicker.js";

const DISPLAY_SELECTION_ERROR_CODES = new Set(["display.not.available", "display.not.found"]);

export function handleSystemError(message) {
  setFeedbackMessage(message.message);

  if (DISPLAY_SELECTION_ERROR_CODES.has(message.code)) {
    doctorState.displayOid = null;
    doctorState.displayHuid = null;
    setDisplaySelectionStatus("Display ఎంచుకోలేదు", false);
    updateBadgeView();
    renderDialerView();
    renderActiveCard();
    requestAvailableDisplays();
    openDisplayPicker(message.message);
    return;
  }

  setModalError(message.message);
}
