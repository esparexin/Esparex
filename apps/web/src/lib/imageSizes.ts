// Mirror the two-column gutters and gap so a 390px @2x screen can select 384w.
// Desktop results reserve 260px for filters, 32px for the sidebar gap,
// 64px for outer padding and 40px for the two gaps inside the 80rem shell.
export const GRID_IMAGE_SIZES = "(max-width: 639px) calc(50vw - 1.3125rem), (max-width: 1023px) 33vw, min(25vw, 20rem)";
export const BROWSE_IMAGE_SIZES = "(max-width: 767px) calc(50vw - 1.0625rem), (max-width: 1023px) calc(50vw - 1.9375rem), calc((min(100vw, 80rem) - 24.75rem) / 3)";
export const LIST_IMAGE_SIZES = "(max-width: 639px) 96px, 128px";
export const DETAIL_IMAGE_SIZES = "(max-width: 1023px) 100vw, (max-width: 1279px) 60vw, 52rem";
