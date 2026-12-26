import { compatibleSuccessSchema, errorEnvelopeSchema, responsePageSchema } from "@esparex/contracts";
import { APIError } from "./APIError";
import { type ApiResult, createApiErrorResult } from './apiResultErrors';

export { type ApiResult } from './apiResultErrors';
export interface PaginationEnvelope {
  page: number;
  limit: number;
  total?: number;
  totalPages?: number;
  hasMore?: boolean;
  cursor?: string | null;
  nextCursor?: string;
}

interface PaginatedApiResult<T> {
  data: T[];
  pagination: PaginationEnvelope;
}

// Decode the transport before exposing the payload. Resource adapters validate
// the returned unknown value against the corresponding shared DTO.
export function unwrapApiPayload<T = unknown>(response: unknown): T | null {
  let value = response;
  for (let depth = 0; depth <= 4; depth++) {
    if (value == null) return null;
    if (typeof value !== "object" || Array.isArray(value)) return value as T;
    if ("success" in value) {
      if (value.success === false) {
        const failure = errorEnvelopeSchema.safeParse(value);
        throw new APIError({
          source: "backend",
          status: failure.success ? failure.data.status : 502,
          message: failure.success ? failure.data.error : "Invalid API failure response",
        });
      }
      return compatibleSuccessSchema.parse(value).data as T;
    }
    if ("data" in value) value = value.data;
    else if ("output" in value) value = value.output;
    else if ("items" in value && Array.isArray(value.items)) return value.items as T;
    else return value as T;
  }
  throw new Error("Excessive API response nesting");
}

const extractPaginationObject = (obj: unknown, depth = 0): PaginationEnvelope | null => {
  if (!obj || typeof obj !== "object" || depth > 4) return null;
  if ("pagination" in obj) return responsePageSchema.parse(obj.pagination);
  if ("page" in obj && "total" in obj) return responsePageSchema.parse(obj);
  if ("meta" in obj && obj.meta && typeof obj.meta === "object" && "pagination" in obj.meta) {
    return responsePageSchema.parse(obj.meta.pagination);
  }
  if ("data" in obj) return extractPaginationObject(obj.data, depth + 1);
  if ("output" in obj) return extractPaginationObject(obj.output, depth + 1);
  return null;
};

const unwrapPagination = (response: unknown): PaginationEnvelope => {
  const pagination = extractPaginationObject(response);
  if (!pagination) {
    return { page: 1, limit: 0, total: 0, totalPages: 0, hasMore: false };
  }

  const page = Number(pagination.page || 1);
  const limit = Number(pagination.limit || 0);
  const total = typeof pagination.total === "number" ? pagination.total : undefined;
  const totalPages =
    typeof pagination.totalPages === "number"
      ? pagination.totalPages
      : (typeof total === "number" && limit > 0 ? Math.ceil(total / limit) : undefined);
  const hasMore =
    typeof pagination.hasMore === "boolean"
      ? pagination.hasMore
      : (typeof totalPages === "number" ? page < totalPages : undefined);

  return {
    page,
    limit,
    total,
    totalPages,
    hasMore,
    cursor: typeof pagination.cursor === "string" || pagination.cursor === null ? pagination.cursor : undefined,
    nextCursor:
      typeof pagination.nextCursor === "string" ? pagination.nextCursor : undefined,
  };
};

export const toApiResult = async <T>(apiCall: Promise<unknown>): Promise<ApiResult<T>> => {
  try {
    const response = await apiCall;
    return { data: unwrapApiPayload<T>(response), error: null };
  } catch (error) {
    return createApiErrorResult(error);
  }
};

export const toPaginatedApiResult = async <T>(
  apiCall: Promise<unknown>
): Promise<ApiResult<PaginatedApiResult<T>>> => {
  try {
    const response = await apiCall;
    const data = unwrapApiPayload<T[] | { data?: T[]; items?: T[]; pagination?: PaginationEnvelope }>(response);
    const arrayData = Array.isArray(data) ? data : data?.items ?? data?.data;
    if (!Array.isArray(arrayData)) throw new Error("Invalid API collection");

    const pagination = extractPaginationObject(response)
      ? unwrapPagination(response)
      : unwrapPagination(data);

    return {
      data: {
        data: arrayData,
        pagination,
      },
      error: null,
    };
  } catch (error) {
    return createApiErrorResult(error);
  }
};

// DELETE returns 204 with an empty body. Older clients also receive an explicit success envelope.
export function assertDeletionConfirmed(response: unknown) {
  if (response === "" || response === undefined) return;
  const result = compatibleSuccessSchema.safeParse(response);
  if (!result.success || (result.data.data !== null && result.data.data !== true)) {
    throw new Error("Deletion could not be confirmed.");
  }
}
