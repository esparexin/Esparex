import { config } from "zod/v4/core";

// Keep browser validation compatible with CSP before any schemas initialize.
config({ jitless: true });
