import { dispatchAccountHistory } from "./lib/accountHistory";
import { config } from "zod/v4/core";

// Keep browser validation compatible with CSP before any schemas initialize.
config({ jitless: true });

// Register before the router so a dirty profile can defer a menu traversal before unmount.
window.addEventListener("popstate", dispatchAccountHistory, true);
