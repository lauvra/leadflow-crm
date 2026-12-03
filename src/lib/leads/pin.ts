/**
 * Temporary client-side PIN gate. Not real security: replace with a server-verified
 * check when the database is connected. PIN comes from VITE_INBOX_PIN (default 1234).
 */
const SESSION_KEY = "leadflow.inbox.unlocked";
export const expectedPin = () => (import.meta.env["VITE_INBOX_PIN"] as string | undefined) ?? "1234";
export const isUnlocked = () => sessionStorage.getItem(SESSION_KEY) === "1";
export const unlock = (pin: string) => {
  const ok = pin === expectedPin();
  if (ok) sessionStorage.setItem(SESSION_KEY, "1");
  return ok;
};
export const lock = () => sessionStorage.removeItem(SESSION_KEY);
