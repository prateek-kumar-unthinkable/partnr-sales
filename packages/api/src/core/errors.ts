/** A response with a non-2xx status, normalised across the old and new error formats in the API docs. */
export class ApiError extends Error {
  readonly status: number;
  /** Machine code, e.g. "invalid_otp", "out_of_range". "http_<status>" when the server sent none. */
  readonly code: string;
  /** Per-field messages for validation errors. */
  readonly fields: Record<string, string[]>;
  /** The response body exactly as received. */
  readonly body: unknown;
  readonly operationId?: string;

  constructor(status: number, body: unknown, operationId?: string) {
    const n = normaliseError(status, body);
    super(n.message);
    this.name = 'ApiError';
    this.status = status;
    this.code = n.code;
    this.fields = n.fields;
    this.body = body;
    this.operationId = operationId;
  }
}

const asStrings = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : [String(v)]);

/**
 * Formats seen in the docs:
 *  - new:  { error: { code, message, fields?, ...extra } }
 *  - old:  { detail, code? } | { code, message } | ["Already Checked In."] | { field: ["msg"] }
 */
export function normaliseError(status: number, body: unknown): { code: string; message: string; fields: Record<string, string[]> } {
  const fallback = { code: `http_${status}`, message: `Request failed with status ${status}`, fields: {} as Record<string, string[]> };
  if (body === null || body === undefined || body === '') return fallback;
  if (typeof body === 'string') return { ...fallback, message: body };
  if (Array.isArray(body)) return { ...fallback, message: body.map(String).join(' ') || fallback.message };
  if (typeof body !== 'object') return fallback;
  const b = body as Record<string, unknown>;
  if (b.error && typeof b.error === 'object') {
    const e = b.error as Record<string, unknown>;
    const fields: Record<string, string[]> = {};
    if (e.fields && typeof e.fields === 'object') for (const [k, v] of Object.entries(e.fields)) fields[k] = asStrings(v);
    return { code: String(e.code ?? fallback.code), message: String(e.message ?? fallback.message), fields };
  }
  if (typeof b.detail === 'string' || typeof b.message === 'string' || typeof b.code === 'string') {
    return { code: String(b.code ?? fallback.code), message: String(b.detail ?? b.message ?? fallback.message), fields: {} };
  }
  const fields: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(b)) fields[k] = asStrings(v);
  const first = Object.entries(fields)[0];
  return { code: status === 400 ? 'validation' : fallback.code, message: first ? `${first[0]}: ${first[1].join(' ')}` : fallback.message, fields };
}
