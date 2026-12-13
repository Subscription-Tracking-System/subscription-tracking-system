import type { Subscription } from "../api/types";
import { todayKey } from "./dates";

/** #102: a subscription still in its free trial has not been charged yet (trial end today counts). */
export const inTrial = (s: Pick<Subscription, "trialEndsAt">, today: string = todayKey()) =>
  !!s.trialEndsAt && s.trialEndsAt.slice(0, 10) >= today;
