import { resolveRuntimeApiBaseUrl } from "./runtimeApiBase";

/* ======================================================
   BASE_URL
====================================================== */
export let BASE_URL = resolveRuntimeApiBaseUrl();

// 📐 STANDARDIZE TRAILING SLASH FOR RELATIVE PATH RESOLUTION
BASE_URL = BASE_URL.replace(/\/$/, '') + '/';
