import { doctorState } from "../state/store.js";
import { parseDisplayInput } from "./parseDisplayInput.js";
import { emitSocketMessage } from "../socket/emit.js";
import { setDisplaySelectionStatus } from "../dom/statusPills.js";
import { updateBadgeView } from "../dom/badgeView.js";
import { renderDialerView, setFeedbackMessage } from "../dom/dialerView.js";
import { renderActiveCard } from "../dom/activeCardView.js";
import { setModalError } from "../dom/modalView.js";

export function selectDisplayFromInput(rawInput) {
  const target = parseDisplayInput(rawInput);
  if (!target) {
    setModalError("సరైన Display UUID, URL లేదా Display number ఇవ్వండి.");
    return false;
  }
  if (!doctorState.socket?.connected || !doctorState.doctorReady) {
    setModalError("సర్వర్ కనెక్షన్ కోసం వేచి ఉండండి…");
    return false;
  }

  doctorState.targetOid = target.displayOid || "";
  doctorState.displayOid = null;
  doctorState.displayHuid = null;
  setModalError("");
  updateBadgeView();
  setDisplaySelectionStatus("డిస్‌ప్లే ఎంచుకుంటోంది…", null);
  setFeedbackMessage("డిస్‌ప్లేతో కనెక్ట్ అవుతోంది…");
  renderDialerView();
  renderActiveCard();
  return emitSocketMessage({ type: "doctor.display.select", ...target });
}
