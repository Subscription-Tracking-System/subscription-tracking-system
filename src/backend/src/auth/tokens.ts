import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Session tokens for local accounts: compact JWTs signed with HMAC-SHA256 (RFC 7519), matching the
 * `bearerFormat: JWT` already in api/openapi.yaml. Claims: iss, sub (user id), iat, exp.
 * The secret comes from JWT_SECRET; tokens signed with another secret, expired or altered are rejected.
 */
export const TOKEN_ISSUER = "subscription-tracking-system";
export const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

const b64 = (v: object | Buffer) => (Buffer.isBuffer(v) ? v : Buffer.from(JSON.stringify(v))).toString("base64url");
const HEADER = b64({ alg: "HS256", typ: "JWT" });

export class TokenService {
  constructor(
    private readonly secret: Buffer,
    private readonly now: () => Date = () => new Date(),
    readonly ttlSeconds = TOKEN_TTL_SECONDS,
  ) {
    if (secret.length < 32) throw new Error("The token secret must be at least 32 bytes long");
  }

  /** `notBefore` (seconds): the token's iat is never earlier, so it outlives a password change in the same second. */
  issue(userId: string, notBefore = 0): { token: string; expiresAt: string } {
    const iat = Math.max(Math.floor(this.now().getTime() / 1000), notBefore);
    const exp = iat + this.ttlSeconds;
    const body = `${HEADER}.${b64({ iss: TOKEN_ISSUER, sub: userId, iat, exp })}`;
    return { token: `${body}.${this.sign(body)}`, expiresAt: new Date(exp * 1000).toISOString() };
  }

  /** The user id of a valid token, otherwise undefined. */
  verify(token: string): string | undefined {
    return this.claims(token)?.sub;
  }

  /** User id and issue time (seconds) of a valid token, otherwise undefined. */
  claims(token: string): { sub: string; iat: number } | undefined {
    const parts = token.split(".");
    if (parts.length !== 3 || parts[0] !== HEADER) return undefined;
    const body = `${parts[0]}.${parts[1]}`;
    const given = Buffer.from(parts[2]!, "base64url");
    const expected = Buffer.from(this.sign(body), "base64url");
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return undefined;
    let claims: { iss?: unknown; sub?: unknown; exp?: unknown; iat?: unknown };
    try {
      claims = JSON.parse(Buffer.from(parts[1]!, "base64url").toString("utf8")) as typeof claims;
    } catch {
      return undefined;
    }
    if (claims.iss !== TOKEN_ISSUER || typeof claims.sub !== "string" || !claims.sub || typeof claims.exp !== "number") return undefined;
    if (claims.exp * 1000 <= this.now().getTime()) return undefined;
    return { sub: claims.sub, iat: typeof claims.iat === "number" ? claims.iat : 0 };
  }

  private sign(body: string) {
    return createHmac("sha256", this.secret).update(body).digest("base64url");
  }
}
