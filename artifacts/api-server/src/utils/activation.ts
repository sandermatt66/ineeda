import type Stripe from "stripe";
import { and, eq } from "drizzle-orm";
import { providers } from "@workspace/db";
import { db } from "../db";
import { logger } from "../lib/logger";
import { quoteProvider } from "./capacity";

/** What a provider owes, in cents. Used both to charge and to check the charge. */
export function amountDueCents(
  isPromotionalPricing: boolean | null,
  quote: { monthlyCost: number; promotionalAnnualCost: number },
) {
  return Math.round((isPromotionalPricing ? quote.promotionalAnnualCost : quote.monthlyCost) * 100);
}

export type ActivationResult = "active" | "not_paid" | "rejected";

/**
 * The only way a provider becomes active. `intent` must come from Stripe itself
 * (retrieved with the secret key, or from a signature-verified webhook).
 */
export async function activateFromPayment(intent: Stripe.PaymentIntent): Promise<ActivationResult> {
  if (intent.status !== "succeeded") return "not_paid";

  const reject = (reason: string): ActivationResult => {
    logger.warn({ paymentIntentId: intent.id }, `Payment did not activate a provider: ${reason}`);
    return "rejected";
  };

  const providerId = Number(intent.metadata?.providerId);
  if (!Number.isSafeInteger(providerId) || providerId <= 0) return reject("no provider on payment");

  const [provider] = await db.select().from(providers).where(eq(providers.id, providerId));
  if (!provider) return reject("provider not found");
  if (provider.status === "active") return "active";
  if (provider.status !== "pending_payment") return reject("provider is not awaiting payment");

  const expected = amountDueCents(provider.isPromotionalPricing, await quoteProvider(provider.id));
  if (expected <= 0 || intent.currency !== "usd" || intent.amount_received !== expected) {
    return reject("amount or currency does not match the price");
  }

  // Conditional on the status so the webhook and the browser cannot both activate.
  await db
    .update(providers)
    .set({ status: "active", subscriptionStatus: "active", subscriptionStartDate: new Date() })
    .where(and(eq(providers.id, provider.id), eq(providers.status, "pending_payment")));
  logger.info({ providerId: provider.id, paymentIntentId: intent.id }, "Provider activated");
  return "active";
}
