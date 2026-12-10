import { displayState } from "../../state/store.js";
import { saveDisplayUuid } from "../../storage/uuidStorage.js";
import { renderTokenView } from "../../dom/tokenView.js";
import { updateIdentityLabels } from "../../dom/identityLabels.js";
import { openRegistrationModal, setDisplayStatusText } from "../../dom/modalView.js";

export function handleDisplayReady(message) {
  displayState.oid = message.oid;
  displayState.huid = message.huid;
  displayState.activeCall = null;

  saveDisplayUuid(message.oid);
  updateIdentityLabels();
  renderTokenView();
  setDisplayStatusText(`Display #${message.huid} is online and ready for tokens.`);
  if (!message.restored) openRegistrationModal();
}
