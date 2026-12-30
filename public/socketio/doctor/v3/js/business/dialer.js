import { doctorState } from "../state/store.js";

export function appendDigit(digit) {
  if (!/^\d$/.test(String(digit)) || doctorState.currentDigits.length >= 3) return false;
  doctorState.currentDigits += String(digit);
  return true;
}

export function clearDigits() {
  doctorState.currentDigits = "";
}

export function backspaceDigit() {
  doctorState.currentDigits = doctorState.currentDigits.slice(0, -1);
}

let LocalFuncForjVarLocaldialedNumber = () => {
  let jVarLocaldialedNumber = document.getElementById('dialedNumber');

  if (jVarLocaldialedNumber === null === false) {
    return jVarLocaldialedNumber.innerHTML;
  };
};

export function setQuickNextDigits() {
  const dialedNumber = LocalFuncForjVarLocaldialedNumber();
  const num = Number.isFinite(Number(dialedNumber)) ? Number(dialedNumber) : 0;
  // jFLocalToInputdialedNumber(num + 1);
  doctorState.currentDigits = String(num + 1);

  // console.log("dialedNumber : ", num, num + 1);

  // const base = doctorState.activeCall?.number ? Number(doctorState.activeCall.number) : doctorState.lastSentNumber;
  // const next = Math.min(999, (isFinite(base) ? base : 0) + 1);
  // doctorState.currentDigits = String(next);
}
