import type { Locale } from "../types.js";

/** E-mail with the password reset link, in the language of the request (Accept-Language). */
export function passwordResetEmail(link: string, minutes: number, locale: Locale) {
  return locale === "tr-TR"
    ? {
        subject: "Abonelik Takip Sistemi: şifre sıfırlama",
        text: [
          "Şifrenizi sıfırlamak için bu bağlantıyı açın:",
          "",
          link,
          "",
          `Bağlantı ${minutes} dakika geçerlidir ve yalnızca bir kez kullanılabilir.`,
          "Bu isteği siz yapmadıysanız bu e-postayı yok sayın; şifreniz değişmez.",
        ].join("\n"),
      }
    : {
        subject: "Subscription Tracking System: reset your password",
        text: [
          "Open this link to reset your password:",
          "",
          link,
          "",
          `The link is valid for ${minutes} minutes and works once.`,
          "If you did not ask for this, ignore this e-mail; your password stays the same.",
        ].join("\n"),
      };
}
