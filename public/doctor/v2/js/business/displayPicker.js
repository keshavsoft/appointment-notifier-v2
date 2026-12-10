import { doctorState } from "../state/store.js";
import { emitSocketMessage } from "../socket/emit.js";
import { selectDisplayFromInput } from "./selectDisplay.js";
import { setModalError } from "../dom/modalView.js";

function setPickerStatus(text) {
  const element = document.getElementById("displayPickerStatus");
  if (element) element.textContent = text;
}

function renderDisplays(displays = []) {
  const list = document.getElementById("displayList");
  if (!list) return;

  list.replaceChildren();
  if (!displays.length) {
    const empty = document.createElement("div");
    empty.className = "display-empty";
    empty.textContent = "ప్రస్తుతం ఆన్‌లైన్‌లో Displays లేవు.";
    list.append(empty);
    setPickerStatus("0 online displays");
    return;
  }

  displays.forEach((display) => {
    const displayHuid = Number(display.displayHuid);
    const displayOid = String(display.displayOid || "").trim();
    if (!Number.isSafeInteger(displayHuid) || displayHuid < 1 || !displayOid) return;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "display-option";
    button.setAttribute("role", "listitem");
    if (display.isSelected || doctorState.displayOid === displayOid) button.classList.add("current");

    const number = document.createElement("strong");
    number.textContent = `Display #${displayHuid}`;

    const detail = document.createElement("small");
    detail.textContent = display.isSelected ? "ప్రస్తుత Display" : "ఆన్‌లైన్‌లో ఉంది";

    button.append(number, detail);
    button.addEventListener("click", () => {
      setModalError("");
      setPickerStatus(`Display #${displayHuid} కు కనెక్ట్ అవుతోంది…`);
      if (selectDisplayFromInput(displayOid)) {
        document.getElementById("keyModal")?.classList.remove("active");
      }
    });
    list.append(button);
  });

  setPickerStatus(`${displays.length} online displays`);
}

export function requestAvailableDisplays() {
  const list = document.getElementById("displayList");
  if (list) list.innerHTML = '<div class="display-empty">Displays లోడ్ అవుతున్నాయి…</div>';
  setPickerStatus("Loading online Displays…");
  setModalError("");

  if (!doctorState.socket?.connected || !doctorState.doctorReady) {
    setPickerStatus("సర్వర్ కనెక్షన్ కోసం వేచి ఉండండి…");
    setModalError("సర్వర్ కనెక్ట్ అయిన తర్వాత మళ్లీ ప్రయత్నించండి.");
    return false;
  }

  return emitSocketMessage({ type: "doctor.displays.list" });
}

export function handleAvailableDisplays(message) {
  if (message?.type !== "doctor.displays.list.result") return false;
  if (message.error) {
    setPickerStatus("Displays could not be loaded");
    setModalError(message.message || "Displays పొందలేకపోయాము.");
    return true;
  }
  renderDisplays(Array.isArray(message.displays) ? message.displays : []);
  return true;
}
