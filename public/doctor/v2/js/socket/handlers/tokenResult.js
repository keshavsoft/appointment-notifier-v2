import { doctorState } from "../../state/store.js";
import { setFeedbackMessage } from "../../dom/dialerView.js";

export function handleTokenResult(message) {
  const sentLabel = doctorState.pendingSentNumber || doctorState.activeCall?.number || "";
  const status = message.delivered ? "sent" : "could not be sent";
  setFeedbackMessage(`Token ${sentLabel} ${status} to Display #${message.displayHuid}`);
}
