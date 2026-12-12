import type { MessageKey } from "../i18n";

/**
 * Problem codes whose text the UI can phrase itself (i18n/*.json `api.<CODE>.*`). Using the local
 * text means a message that is already on screen is translated again when the language changes.
 * INVALID_INPUT is not listed: its API detail names the exact field, so the API text is shown.
 */
const LOCAL_DETAIL: Readonly<Record<string, MessageKey>> = {
  DUPLICATE_SUBSCRIPTION: "api.DUPLICATE_SUBSCRIPTION.detail",
  INVALID_CURRENCY: "api.INVALID_CURRENCY.detail",
  UNAUTHORIZED: "api.UNAUTHORIZED.detail",
  SUBSCRIPTION_NOT_FOUND: "api.SUBSCRIPTION_NOT_FOUND.detail",
};
const LOCAL_TITLE: Readonly<Record<string, MessageKey>> = {
  INVALID_INPUT: "api.INVALID_INPUT.title",
  INVALID_CURRENCY: "api.INVALID_CURRENCY.title",
  UNAUTHORIZED: "banner.unauthorizedTitle",
  SUBSCRIPTION_NOT_FOUND: "api.SUBSCRIPTION_NOT_FOUND.title",
  DUPLICATE_SUBSCRIPTION: "api.DUPLICATE_SUBSCRIPTION.title",
};

export const localDetailKey = (code: string): MessageKey | undefined => LOCAL_DETAIL[code];
export const localTitleKey = (code: string): MessageKey | undefined => LOCAL_TITLE[code];
