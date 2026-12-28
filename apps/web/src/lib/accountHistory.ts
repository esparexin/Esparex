// Keep the startup listener independent of React and the account page bundle.
export const ACCOUNT_MENU_HASH = "#more";

type AccountListener = (event: PopStateEvent) => void;
let activeListener: AccountListener | undefined;

export function dispatchAccountHistory(event: PopStateEvent) {
  activeListener?.(event);
}

export function subscribeToAccountHistory(listener: AccountListener) {
  activeListener = listener;
  return () => {
    if (activeListener === listener) activeListener = undefined;
  };
}
