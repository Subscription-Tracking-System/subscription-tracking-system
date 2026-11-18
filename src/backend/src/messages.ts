import type { Locale } from "./types.js";

export type ErrorCode =
  | "INVALID_INPUT"
  | "INVALID_CURRENCY"
  | "UNAUTHORIZED"
  | "SUBSCRIPTION_NOT_FOUND"
  | "DUPLICATE_SUBSCRIPTION"
  | "NOT_FOUND"
  | "INTERNAL_ERROR";

/** Stable codes with localized title/detail. The code never changes with the locale. */
const titles: Record<Locale, Record<ErrorCode, string>> = {
  "en-US": {
    INVALID_INPUT: "Bad Request",
    INVALID_CURRENCY: "Bad Request",
    UNAUTHORIZED: "Unauthorized",
    SUBSCRIPTION_NOT_FOUND: "Not Found",
    DUPLICATE_SUBSCRIPTION: "Conflict",
    NOT_FOUND: "Not Found",
    INTERNAL_ERROR: "Internal Server Error",
  },
  "tr-TR": {
    INVALID_INPUT: "Geçersiz İstek",
    INVALID_CURRENCY: "Geçersiz İstek",
    UNAUTHORIZED: "Yetkisiz",
    SUBSCRIPTION_NOT_FOUND: "Bulunamadı",
    DUPLICATE_SUBSCRIPTION: "Çakışma",
    NOT_FOUND: "Bulunamadı",
    INTERNAL_ERROR: "Sunucu Hatası",
  },
};

export type DetailKey =
  | "price"
  | "name"
  | "billingCycle"
  | "renewalDate"
  | "status"
  | "body"
  | "emptyUpdate"
  | "unknownField"
  | "locale"
  | "json"
  | "currency"
  | "unauthorized"
  | "notFound"
  | "duplicate"
  | "route"
  | "internal";

const details: Record<Locale, Record<DetailKey, string>> = {
  "en-US": {
    price: "Price must be a nonnegative number.",
    name: "Name must not be blank.",
    billingCycle: "Billing cycle must be MONTHLY or YEARLY.",
    renewalDate: "Renewal date must be an ISO 8601 date-time with a UTC offset.",
    status: "Status must be ACTIVE, PAUSED, or CANCELLED.",
    body: "The request body is missing a required field or has the wrong type.",
    emptyUpdate: "At least one field is required.",
    unknownField: "The request contains an unsupported field.",
    locale: "Supported languages are tr-TR and en-US.",
    json: "The request body is not valid JSON.",
    currency: "Supported currencies are TRY, USD, and EUR.",
    unauthorized: "A valid Bearer token is required.",
    notFound: "The requested subscription was not found.",
    duplicate: "A subscription with this name already exists for this user.",
    route: "The requested resource was not found.",
    internal: "An unexpected error occurred.",
  },
  "tr-TR": {
    price: "Fiyat sıfır veya pozitif bir sayı olmalıdır.",
    name: "Ad boş olamaz.",
    billingCycle: "Ödeme periyodu MONTHLY veya YEARLY olmalıdır.",
    renewalDate: "Yenileme tarihi UTC farkı içeren bir ISO 8601 tarih-saat değeri olmalıdır.",
    status: "Durum ACTIVE, PAUSED veya CANCELLED olmalıdır.",
    body: "İstek gövdesinde zorunlu bir alan eksik veya türü yanlış.",
    emptyUpdate: "En az bir alan gereklidir.",
    unknownField: "İstek desteklenmeyen bir alan içeriyor.",
    locale: "Desteklenen diller tr-TR ve en-US’tir.",
    json: "İstek gövdesi geçerli JSON değil.",
    currency: "Desteklenen para birimleri TRY, USD ve EUR’dur.",
    unauthorized: "Geçerli bir Bearer token gereklidir.",
    notFound: "İstenen abonelik bulunamadı.",
    duplicate: "Bu isimde bir aboneliğiniz zaten var.",
    route: "İstenen kaynak bulunamadı.",
    internal: "Beklenmeyen bir hata oluştu.",
  },
};

export const title = (locale: Locale, code: ErrorCode) => titles[locale][code];
export const detail = (locale: Locale, key: DetailKey) => details[locale][key];
