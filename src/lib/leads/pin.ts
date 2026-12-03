import { verifyInboxPin } from "./leads.functions";

/** The PIN is checked on the server (INBOX_PIN secret) for every inbox request; the browser only keeps it for this tab session. */
const SESSION_KEY = "leadflow.inbox.pin";
export const getPin = () => sessionStorage.getItem(SESSION_KEY) ?? "";
export const isUnlocked = () => getPin().length === 4;
export const unlock = async (pin: string) => {
  const { ok } = await verifyInboxPin({ data: { pin } });
  if (ok) sessionStorage.setItem(SESSION_KEY, pin);
  return ok;
};
export const lock = () => sessionStorage.removeItem(SESSION_KEY);
