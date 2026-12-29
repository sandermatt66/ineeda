import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, boolean, timestamp, serial, index, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// ZIP Code database with geolocation
export const zipCodes = pgTable("zip_codes", {
  zipCode: varchar("zip_code", { length: 5 }).primaryKey(),
  city: text("city").notNull(),
  state: varchar("state", { length: 2 }).notNull(),
  latitude: decimal("latitude", { precision: 10, scale: 7 }).notNull(),
  longitude: decimal("longitude", { precision: 10, scale: 7 }).notNull(),
}, (table) => ({
  latLngIdx: index("lat_lng_idx").on(table.latitude, table.longitude),
}));

export const insertZipCodeSchema = createInsertSchema(zipCodes);
export type InsertZipCode = z.infer<typeof insertZipCodeSchema>;
export type ZipCode = typeof zipCodes.$inferSelect;

// Service types (Plumber, Electrician, HVAC, etc.)
export const services = pgTable("services", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  value: text("value").notNull().unique(), // URL-friendly value
});

export const insertServiceSchema = createInsertSchema(services).omit({ id: true });
export type InsertService = z.infer<typeof insertServiceSchema>;
export type Service = typeof services.$inferSelect;

// Service provider companies
export const providers = pgTable("providers", {
  id: serial("id").primaryKey(),
  companyName: text("company_name").notNull(),
  contactName: text("contact_name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull(),
  addressStreet: text("address_street").notNull(),
  addressCity: text("address_city").notNull(),
  addressZip: varchar("address_zip", { length: 5 }).notNull(),
  primaryServiceZip: varchar("primary_service_zip", { length: 5 }).references(() => zipCodes.zipCode),
  status: text("status").default("pending_payment").notNull(), // pending_payment, active, inactive
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  subscriptionStatus: text("subscription_status"), // active, cancelled, past_due, etc.
  isPromotionalPricing: boolean("is_promotional_pricing").default(false), // 6 months free over 1 year
  subscriptionStartDate: timestamp("subscription_start_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertProviderSchema = createInsertSchema(providers).omit({ 
  id: true, 
  createdAt: true,
  stripeCustomerId: true,
  stripeSubscriptionId: true,
  subscriptionStatus: true,
  subscriptionStartDate: true,
});

export type InsertProvider = z.infer<typeof insertProviderSchema>;
export type Provider = typeof providers.$inferSelect;

// Junction table: Provider -> Services (one provider can offer multiple services)
export const providerServices = pgTable("provider_services", {
  id: serial("id").primaryKey(),
  providerId: integer("provider_id").notNull().references(() => providers.id, { onDelete: "cascade" }),
  serviceId: integer("service_id").notNull().references(() => services.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  providerServiceIdx: index("provider_service_idx").on(table.providerId, table.serviceId),
  uniqueProviderService: uniqueIndex("unique_provider_service_idx").on(table.providerId, table.serviceId),
}));

export const insertProviderServiceSchema = createInsertSchema(providerServices).omit({ 
  id: true, 
  createdAt: true 
});

export type InsertProviderService = z.infer<typeof insertProviderServiceSchema>;
export type ProviderService = typeof providerServices.$inferSelect;

// Service coverage: which zip codes each provider-service combination covers
// Max 3 providers per service per zip code
export const serviceCoverage = pgTable("service_coverage", {
  id: serial("id").primaryKey(),
  providerServiceId: integer("provider_service_id").notNull().references(() => providerServices.id, { onDelete: "cascade" }),
  zipCode: varchar("zip_code", { length: 5 }).notNull().references(() => zipCodes.zipCode),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  serviceZipIdx: index("service_zip_idx").on(table.providerServiceId, table.zipCode),
  zipCodeIdx: index("zip_code_idx").on(table.zipCode),
  uniqueProviderServiceZip: uniqueIndex("unique_provider_service_zip_idx").on(table.providerServiceId, table.zipCode),
}));

export const insertServiceCoverageSchema = createInsertSchema(serviceCoverage).omit({ 
  id: true, 
  createdAt: true 
});

export type InsertServiceCoverage = z.infer<typeof insertServiceCoverageSchema>;
export type ServiceCoverage = typeof serviceCoverage.$inferSelect;

// Waitlist for full zip codes (max 3 providers per service per zip)
export const zipCodeWaitlist = pgTable("zip_code_waitlist", {
  id: serial("id").primaryKey(),
  providerServiceId: integer("provider_service_id").notNull().references(() => providerServices.id, { onDelete: "cascade" }),
  zipCode: varchar("zip_code", { length: 5 }).notNull().references(() => zipCodes.zipCode),
  requestedDate: timestamp("requested_date").defaultNow().notNull(),
  notified: boolean("notified").default(false).notNull(),
}, (table) => ({
  waitlistZipIdx: index("waitlist_zip_idx").on(table.zipCode),
}));

export const insertZipCodeWaitlistSchema = createInsertSchema(zipCodeWaitlist).omit({ 
  id: true, 
  requestedDate: true 
});

export type InsertZipCodeWaitlist = z.infer<typeof insertZipCodeWaitlistSchema>;
export type ZipCodeWaitlist = typeof zipCodeWaitlist.$inferSelect;
