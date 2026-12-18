import type { AdminEnvelope } from "@/types/admin";

export class AdminApiError<T = unknown> extends Error {
  status: number;
  payload: AdminEnvelope<T>;

  constructor(message: string, status: number, payload: AdminEnvelope<T>) {
    super(message);
    this.status = status;
    this.payload = payload;
  }

  /** True if this error is an expected 4xx business rule violation rather than a 5xx system fault. */
  get isBusinessError(): boolean {
    return this.status >= 400 && this.status < 500;
  }

  /** True if this error is a 5xx infrastructure failure. */
  get isSystemError(): boolean {
    return this.status >= 500;
  }

  /**
   * Resolves a human-readable message from a standardized Admin error payload.
   * Handles nested { error: { message } } schema (SSOT) and simple { message } or { error } strings.
   */
  static resolveMessage(error: unknown, fallback: string): string {
    if (error instanceof AdminApiError) {
      const payload = error.payload;

      // 1. Check SSOT nested object: { error: { message } }
      if (payload.error && typeof payload.error === 'object' && typeof (payload.error as Record<string, unknown>).message === 'string') {
        return String((payload.error as Record<string, unknown>).message);
      }

      // 2. Check details if array (validation issues): { details: [{ message }] }
      if (Array.isArray(payload.details)) {
        const first = payload.details.find((d: unknown) => typeof d === 'object' && d !== null && typeof (d as Record<string, unknown>).message === 'string');
        if (first) return String((first as Record<string, unknown>).message);
      }

      // 3. Fallback to simple string properties
      const msg = payload.message || (typeof payload.error === 'string' ? payload.error : undefined) || error.message || fallback;
      return String(msg);
    }

    if (error instanceof Error) return error.message;
    return typeof error === 'string' ? error : fallback;
  }
}

/**
 * Custom error for network-level failures (no HTTP response received)
 */
export class AdminNetworkError extends Error {
  originalError: unknown;
  constructor(message: string, originalError: unknown) {
    super(message);
    this.name = "AdminNetworkError";
    this.originalError = originalError;
  }
}
