import { appendDigit, clearDigits, backspaceDigit, setQuickNextDigits } from "../business/dialer.js";
import { requestAvailableDisplays } from "../business/displayPicker.js";
import { selectDisplayFromInput } from "../business/selectDisplay.js";
import { sendDialedToken, recallActiveToken } from "../business/sendToken.js";
import { renderDialerView } from "../dom/dialerView.js";
import { openDisplayPicker, closeDisplayPicker } from "../dom/modalView.js";

export const actions = {
  pressDigit(event, matchElement) {
    const button = matchElement || event.target.closest("[data-digit]");
    const digit = button?.getAttribute("data-digit");
    if (appendDigit(digit)) renderDialerView();
  },

  clearDigits() {
    clearDigits();
    renderDialerView();
  },

  backspaceDigit() {
    backspaceDigit();
    renderDialerView();
  },

  quickNextToken() {
    setQuickNextDigits();
    renderDialerView();
  },

  sendDialedToken() {
    sendDialedToken();
  },

  recallActiveToken() {
    recallActiveToken();
  },

  openDisplayPicker() {
    openDisplayPicker();
    requestAvailableDisplays();
  },

  refreshDisplays() {
    requestAvailableDisplays();
  },

  selectDisplay() {
    const input = document.getElementById("displayIdInput");
    if (selectDisplayFromInput(input?.value || "")) {
      document.getElementById("keyModal")?.classList.remove("active");
    }
  },

  closeDisplayPicker() {
    closeDisplayPicker();
  },

  handleGlobalKey(event) {
    if (document.getElementById("keyModal")?.classList.contains("active")) return;

    if (/^\d$/.test(event.key)) {
      if (appendDigit(event.key)) renderDialerView();
    } else if (event.key === "Backspace") {
      backspaceDigit();
      renderDialerView();
    } else if (event.key === "Escape") {
      clearDigits();
      renderDialerView();
    } else if (event.key === "Enter" && event.target.tagName !== "BUTTON") {
      sendDialedToken();
    }
  }
};

export default actions;
