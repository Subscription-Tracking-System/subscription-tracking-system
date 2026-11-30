/**
 * Name Normalizer (architecture.md, C4 level 3 and class diagram).
 * Duplicate-name rule of contract v0.4.0 / BR-05: trim + case-insensitive, locale-independent
 * toLowerCase(). Turkish "İstanbul" and "istanbul" therefore do NOT collide (Ece, PR #39). The final
 * rule (Q4) is the Product Owner's decision in the SRS; tests/api.test.ts pins the current behaviour.
 */
export const normalizeName = (name: string): string => name.trim().toLowerCase();
