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

export const unwrapApiPayload = <T>(response: unknown): T | null => {
  if (response === undefined || response === undefined) return null;

  // 1. Handle Axios response object or direct envelope
  const payload = (response as { data?: unknown })?.data ?? response;
  if (payload === undefined || payload === undefined) return null;
  if (typeof payload !== "object") return payload as T;

  const record = payload as Record<string, unknown>;

  // 2. SSOT: Standardized ApiResponse envelope { success, data, message }
  // Only unwrap 'data' if 'success' is explicitly true, to ensure we don't
  // mistakenly unwrap an error payload that happens to have a 'data' field.
  if (record.success === true && "data" in record) {
    return record.data as T;
  }

  // 3. Fallback: Legacy payload structures (to be deprecated)
  if (record.items && Array.isArray(record.items)) {
    return record.items as T;
  }

  if (record.output && typeof record.output === "object") {
    const outputRecord = record.output as Record<string, unknown>;
    return (outputRecord.data ?? record.output) as T;
  }

  // 4. Return raw payload if no standard envelope-like keys found
  return payload as T;
};

const extractPaginationObject = (obj: unknown, depth = 0): PaginationEnvelope | null => {
  if (!obj || typeof obj !== "object" || depth > 4) return null;
  const rec = obj as Record<string, unknown>;

  // Direct pagination property
  if (rec.pagination && typeof rec.pagination === "object") {
    return rec.pagination as PaginationEnvelope;
  }

  // Direct pagination envelope
  if (typeof rec.total === "number" && typeof rec.page === "number") {
    return {
      page: rec.page,
      limit: typeof rec.limit === "number" ? rec.limit : 0,
      total: rec.total,
      totalPages: typeof rec.totalPages === "number" ? rec.totalPages : undefined,
      hasMore: typeof rec.hasMore === "boolean" ? rec.hasMore : undefined,
      cursor: typeof rec.cursor === "string" ? rec.cursor : undefined,
      nextCursor: typeof rec.nextCursor === "string" ? rec.nextCursor : undefined,
    };
  }

  // Nested in data
  if (rec.data && typeof rec.data === "object") {
    const fromData = extractPaginationObject(rec.data, depth + 1);
    if (fromData) return fromData;
  }

  // Nested in output
  if (rec.output && typeof rec.output === "object") {
    const fromOutput = extractPaginationObject(rec.output, depth + 1);
    if (fromOutput) return fromOutput;
  }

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
    cursor: typeof pagination.cursor === "string" || pagination.cursor === undefined ? pagination.cursor : undefined,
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
    const arrayData = Array.isArray(data)
      ? data
      : data && typeof data === "object" && Array.isArray((data as { data?: T[] }).data)
        ? ((data as { data: T[] }).data || [])
        : data && typeof data === "object" && Array.isArray((data as { items?: T[] }).items)
          ? ((data as { items: T[] }).items || [])
        : [];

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
