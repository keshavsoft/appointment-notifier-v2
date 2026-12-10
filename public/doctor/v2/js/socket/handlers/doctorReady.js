import { doctorState } from "../../state/store.js";
import { selectDisplayFromInput } from "../../business/selectDisplay.js";
import { requestAvailableDisplays } from "../../business/displayPicker.js";
import { openDisplayPicker } from "../../dom/modalView.js";

export function handleDoctorReady() {
  doctorState.doctorReady = true;

  const autoOid = doctorState.initialUrlOid || doctorState.targetOid;
  if (autoOid) {
    selectDisplayFromInput(autoOid);
    return;
  }

  openDisplayPicker();
  requestAvailableDisplays();
}
