import { db } from "../db";
import { providers, providerServices, serviceCoverage, zipCodeWaitlist } from "@workspace/db";
import { and, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";

export const MAX_PROVIDERS_PER_ZIP = 3;
const MONTHLY_PRICE_PER_ZIP_PER_SERVICE = 10;
const PROMOTIONAL_PAID_MONTHS = 6;

type Executor = Pick<typeof db, "select">;

export const slotKey = (serviceId: number, zipCode: string) => `${serviceId}:${zipCode}`;

/**
 * Taken slots per (service, ZIP). Providers awaiting payment hold their slot,
 * otherwise more than the maximum could end up paying for the same ZIP.
 */
export async function countTakenSlots(executor: Executor, serviceIds: number[], zipCodeList: string[]) {
  const rows = await executor
    .select({
      zipCode: serviceCoverage.zipCode,
      serviceId: providerServices.serviceId,
      count: sql<number>`count(distinct ${providers.id})`,
    })
    .from(serviceCoverage)
    .innerJoin(providerServices, eq(serviceCoverage.providerServiceId, providerServices.id))
    .innerJoin(providers, eq(providerServices.providerId, providers.id))
    .where(
      and(
        inArray(serviceCoverage.zipCode, zipCodeList),
        inArray(providerServices.serviceId, serviceIds),
        eq(serviceCoverage.isActive, true),
        inArray(providers.status, ["active", "pending_payment"]),
        or(isNull(providers.subscriptionStatus), ne(providers.subscriptionStatus, "canceled")),
      ),
    )
    .groupBy(serviceCoverage.zipCode, providerServices.serviceId);

  return new Map(rows.map((row) => [slotKey(row.serviceId, row.zipCode), Number(row.count)]));
}

export function priceFor(billableCount: number) {
  const monthlyCost = billableCount * MONTHLY_PRICE_PER_ZIP_PER_SERVICE;
  return { billableCount, monthlyCost, promotionalAnnualCost: monthlyCost * PROMOTIONAL_PAID_MONTHS };
}

/** What a new registration would be charged for this selection right now. */
export async function quoteSelection(executor: Executor, serviceIds: number[], zipCodeList: string[]) {
  const taken = await countTakenSlots(executor, serviceIds, zipCodeList);
  const waitlisted = serviceIds.flatMap((serviceId) =>
    zipCodeList
      .filter((zipCode) => (taken.get(slotKey(serviceId, zipCode)) ?? 0) >= MAX_PROVIDERS_PER_ZIP)
      .map((zipCode) => ({ serviceId, zipCode })),
  );
  return { ...priceFor(serviceIds.length * zipCodeList.length - waitlisted.length), waitlisted };
}

/** Price of the coverage a registered provider actually holds; waitlisted ZIPs are free. */
export async function quoteProvider(providerId: number) {
  const covered = await db
    .select({ id: serviceCoverage.id })
    .from(serviceCoverage)
    .innerJoin(providerServices, eq(serviceCoverage.providerServiceId, providerServices.id))
    .where(and(eq(providerServices.providerId, providerId), eq(serviceCoverage.isActive, true)));
  const waitlisted = await db
    .select({ serviceId: providerServices.serviceId, zipCode: zipCodeWaitlist.zipCode })
    .from(zipCodeWaitlist)
    .innerJoin(providerServices, eq(zipCodeWaitlist.providerServiceId, providerServices.id))
    .where(eq(providerServices.providerId, providerId));
  return { ...priceFor(covered.length), waitlisted };
}
