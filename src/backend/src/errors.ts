import type { DetailKey, ErrorCode } from "./messages.js";

export class ApiError extends Error {
  constructor(
    public readonly status: 400 | 401 | 404 | 409 | 500,
    public readonly code: ErrorCode,
    public readonly detailKey: DetailKey,
  ) {
    super(code);
  }
}

export const invalidInput = (key: DetailKey = "body") => new ApiError(400, "INVALID_INPUT", key);
export const invalidCurrency = () => new ApiError(400, "INVALID_CURRENCY", "currency");
export const unauthorized = () => new ApiError(401, "UNAUTHORIZED", "unauthorized");
export const notFound = () => new ApiError(404, "SUBSCRIPTION_NOT_FOUND", "notFound");
export const duplicate = () => new ApiError(409, "DUPLICATE_SUBSCRIPTION", "duplicate");
export const budgetNotFound = () => new ApiError(404, "BUDGET_NOT_FOUND", "budgetNotFound");
