import type { Subscription } from "../api/types";
import { daysBetween, todayKey } from "./dates";
import { inTrial } from "./trial";

/**
 * What a cancelled subscription still means (feature: final payment of a cancelled subscription).
 * Nothing is computed from amounts: the stored dates only. A cancelled subscription is charged no
 * more (it is already left out of the totals and the forecast); access runs to the end of the period
 * that was paid for, i.e. the stored renewal date, or to the end of the free trial if it is still in one.
 */
export interface FinalPayment {
  /** YYYY-MM-DD: the day access ends (renewal date, or trial end for a trial). */
  endsOn: string;
  /** Days from today; negative when access has already ended. */
  daysLeft: number;
  trial: boolean;
}

export function finalPayment(s: Pick<Subscription, "status" | "renewalDate" | "trialEndsAt">, today: string = todayKey()): FinalPayment | null {
  if (s.status !== "CANCELLED") return null;
  const trial = inTrial(s, today);
  const endsOn = (trial ? s.trialEndsAt! : s.renewalDate).slice(0, 10);
  return { endsOn, daysLeft: daysBetween(today, endsOn), trial };
}
