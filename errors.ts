export type ErrorCode =
  | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'VALIDATION' | 'RATE_LIMITED'
  | 'INVALID_TRANSITION' | 'SLOT_UNAVAILABLE' | 'CAPACITY_EXCEEDED' | 'EXPIRED'
  | 'EMAIL_TAKEN' | 'INVALID_CREDENTIALS' | 'NOT_YET' | 'BAD_ORIGIN';

const STATUS: Record<ErrorCode, number> = {
  UNAUTHORIZED: 401, FORBIDDEN: 403, NOT_FOUND: 404, VALIDATION: 422, RATE_LIMITED: 429,
  INVALID_TRANSITION: 409, SLOT_UNAVAILABLE: 409, CAPACITY_EXCEEDED: 409, EXPIRED: 409,
  EMAIL_TAKEN: 409, INVALID_CREDENTIALS: 401, NOT_YET: 409, BAD_ORIGIN: 403
};

export class AppError extends Error {
  status: number;
  constructor(public code: ErrorCode, message?: string, public details?: unknown) {
    super(message ?? code);
    this.status = STATUS[code];
  }
}
