import type { Express } from "express";
import { createServer, type Server } from "http";
import { db } from "../db";
import { services, serviceCoverage, zipCodeWaitlist, providers, providerServices, zipCodes } from "@workspace/db";
import { eq, and, sql, inArray } from "drizzle-orm";
import { findZipCodesWithinRadiusWithDistances } from "../utils/proximity";
import { MAX_PROVIDERS_PER_ZIP, countTakenSlots, quoteProvider, quoteSelection, slotKey } from "../utils/capacity";
import Stripe from "stripe";
import { publicDirectory } from "../public-path";

const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY, {
  // Deliberately pinned; the SDK types only allow its own latest version.
  // @ts-expect-error
  apiVersion: "2025-09-30.clover",
}) : null;

export async function registerRoutes(app: Express): Promise<Server> {
  // Missing payment configuration must not prevent browsing or beta registration.
  app.use(["/api/create-subscription", "/api/activate-payment"], (_req, res, next) => {
    if (!stripe) {
      res.status(503).json({ error: "Payments are unavailable until Stripe is configured." });
      return;
    }
    next();
  });
  
  // Search for providers by zip code and service type
  app.get("/api/search", async (req, res): Promise<void> => {
    try {
      const { zipCode, serviceType } = req.query;

      if (!zipCode || !serviceType) {
        res.status(400).json({ error: "zipCode and serviceType are required" });
        return;
      }

      // Find the service by value (URL-friendly name)
      const [service] = await db
        .select()
        .from(services)
        .where(eq(services.value, serviceType as string));

      if (!service) {
        res.status(404).json({ error: "Service not found" });
        return;
      }

      // Find all zip codes within 10 miles
      const nearbyZips = await findZipCodesWithinRadiusWithDistances(zipCode as string, 10);
      const zipCodeList = nearbyZips.map(z => z.zipCode);

      if (zipCodeList.length === 0) {
        res.json({ providers: [], searchZipCode: zipCode });
        return;
      }

      // Find all active providers covering these zip codes for this service
      const providersData = await db
        .select({
          providerId: providers.id,
          companyName: providers.companyName,
          contactName: providers.contactName,
          email: providers.email,
          phone: providers.phone,
          zipCode: serviceCoverage.zipCode,
        })
        .from(serviceCoverage)
        .innerJoin(providerServices, eq(serviceCoverage.providerServiceId, providerServices.id))
        .innerJoin(providers, eq(providerServices.providerId, providers.id))
        .where(
          and(
            eq(providerServices.serviceId, service.id),
            inArray(serviceCoverage.zipCode, zipCodeList),
            eq(serviceCoverage.isActive, true),
            eq(providers.status, 'active') // Only show providers who have completed payment
          )
        );

      // Group by provider and add distance info
      const providerMap = new Map();
      
      for (const pd of providersData) {
        if (!providerMap.has(pd.providerId)) {
          // Find the closest zip code for this provider
          const providerZipData = nearbyZips.find(z => z.zipCode === pd.zipCode);
          
          providerMap.set(pd.providerId, {
            id: pd.providerId,
            companyName: pd.companyName,
            contactName: pd.contactName,
            email: pd.email,
            phone: pd.phone,
            distance: providerZipData?.distance || 0,
            city: providerZipData?.city || '',
            state: providerZipData?.state || '',
            coverageZipCodes: [pd.zipCode]
          });
        } else {
          // Add additional zip code coverage
          const existing = providerMap.get(pd.providerId);
          existing.coverageZipCodes.push(pd.zipCode);
          
          // Update distance if this zip is closer
          const providerZipData = nearbyZips.find(z => z.zipCode === pd.zipCode);
          if (providerZipData && providerZipData.distance < existing.distance) {
            existing.distance = providerZipData.distance;
            existing.city = providerZipData.city;
            existing.state = providerZipData.state;
          }
        }
      }

      // Convert to array, sort by distance, and limit to top 3 closest providers
      const results = Array.from(providerMap.values())
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 3); // Return maximum of 3 providers - the closest ones

      res.json({
        providers: results,
        searchZipCode: zipCode,
        serviceName: service.name,
        radiusMiles: 10,
        nearbyZipCodes: nearbyZips.length
      });
    } catch (error) {
      console.error("Error searching for providers:", error);
      res.status(500).json({ error: "Failed to search for providers" });
    }
  });

  // Serve GeoJSON files with correct content-type
  app.get("/api/geojson/:filename", async (req, res): Promise<void> => {
    try {
      const { filename } = req.params;
      
      // Validate filename to prevent directory traversal
      if (!/^[a-z_]+\.min\.json$/.test(filename)) {
        res.status(400).json({ error: "Invalid filename" });
        return;
      }

      const fs = await import('fs/promises');
      const path = await import('path');
      const filePath = path.resolve(publicDirectory, 'geojson', filename);
      
      try {
        const data = await fs.readFile(filePath, 'utf-8');
        res.setHeader('Content-Type', 'application/json');
        res.send(data);
      } catch (error) {
        res.status(404).json({ error: "GeoJSON file not found" });
      }
    } catch (error) {
      console.error("Error serving GeoJSON:", error);
      res.status(500).json({ error: "Failed to serve GeoJSON" });
    }
  });

  // Get all available services
  app.get("/api/services", async (req, res) => {
    try {
      const allServices = await db.select().from(services).orderBy(services.name);
      res.json(allServices);
    } catch (error) {
      console.error("Error fetching services:", error);
      res.status(500).json({ error: "Failed to fetch services" });
    }
  });

  // Validate zip code exists in database
  app.get("/api/validate-zip", async (req, res): Promise<void> => {
    try {
      const { zip } = req.query;

      if (!zip || typeof zip !== 'string' || zip.length !== 5) {
        res.status(400).json({ valid: false, error: "Invalid zip code format" });
        return;
      }

      const [zipData] = await db
        .select()
        .from(zipCodes)
        .where(eq(zipCodes.zipCode, zip))
        .limit(1);

      if (!zipData) {
        res.json({ valid: false, error: "Zip code not found in our database" });
        return;
      }

      res.json({ valid: true, city: zipData.city, state: zipData.state });
    } catch (error) {
      console.error("Error validating zip code:", error);
      res.status(500).json({ valid: false, error: "Failed to validate zip code" });
    }
  });

  // Get nearby ZIP codes and capacity across the services selected by a provider.
  app.get("/api/nearby-zips", async (req, res): Promise<void> => {
    try {
      const { centerZip, radiusMiles = 25 } = req.query;
      const rawServiceIds = req.query.serviceIds ?? req.query.serviceId;

      if (typeof centerZip !== "string" || !rawServiceIds) {
        res.status(400).json({ error: "centerZip and serviceIds are required" });
        return;
      }

      if (!/^\d{5}$/.test(centerZip)) {
        res.status(400).json({ error: "centerZip must be a 5-digit ZIP code" });
        return;
      }

      const radiusMilesNum = Math.max(1, Math.min(100, Number(radiusMiles) || 25));
      const rawIds = (Array.isArray(rawServiceIds) ? rawServiceIds : [rawServiceIds])
        .filter((value): value is string => typeof value === "string")
        .flatMap((value) => value.split(","));
      const parsedIds = rawIds.map((value) => Number(value));
      if (
        parsedIds.length === 0 ||
        parsedIds.some((value) => !Number.isSafeInteger(value) || value <= 0)
      ) {
        res.status(400).json({ error: "serviceIds must contain valid positive integers" });
        return;
      }
      const serviceIdNums = [...new Set(parsedIds)];

      const matchingServices = await db
        .select({ id: services.id })
        .from(services)
        .where(inArray(services.id, serviceIdNums));
      if (matchingServices.length !== serviceIdNums.length) {
        res.status(400).json({ error: "One or more service IDs were not found" });
        return;
      }

      // Get center zip coordinates
      const [centerZipData] = await db
        .select()
        .from(zipCodes)
        .where(eq(zipCodes.zipCode, centerZip))
        .limit(1);

      if (!centerZipData) {
        res.status(404).json({ error: "Center zip code not found" });
        return;
      }

      const { latitude: centerLat, longitude: centerLon } = centerZipData;

      // Calculate nearby zips using Haversine formula
      // Use LEAST/GREATEST to clamp acos argument to [-1, 1] to prevent NaN errors
      const distanceFormula = sql<number>`(
        3959 * acos(
          LEAST(1, GREATEST(-1,
            cos(radians(${centerLat})) *
            cos(radians(${zipCodes.latitude})) *
            cos(radians(${zipCodes.longitude}) - radians(${centerLon})) +
            sin(radians(${centerLat})) *
            sin(radians(${zipCodes.latitude}))
          ))
        )
      )`;

      const nearbyZips = await db
        .select({
          zipCode: zipCodes.zipCode,
          city: zipCodes.city,
          state: zipCodes.state,
          latitude: zipCodes.latitude,
          longitude: zipCodes.longitude,
          distance: distanceFormula
        })
        .from(zipCodes)
        .where(sql`${distanceFormula} <= ${radiusMilesNum}`)
        .orderBy(distanceFormula);

      // Batch query: Get capacity info for all nearby zips in a single query
      const zipCodeList = nearbyZips.map(z => z.zipCode);
      
      if (zipCodeList.length === 0) {
        res.json({
          centerZip: centerZipData,
          radiusMiles: radiusMilesNum,
          zipCodes: []
        });
        return;
      }

      const takenSlots = await countTakenSlots(db, serviceIdNums, zipCodeList);

      // Merge capacity data with zip codes
      const zipCodesWithCapacity = nearbyZips.map(zip => {
        const capacityByService = serviceIdNums.map((serviceId) => {
          const currentCount = takenSlots.get(slotKey(serviceId, zip.zipCode)) ?? 0;
          return {
            serviceId,
            currentCount,
            isFull: currentCount >= MAX_PROVIDERS_PER_ZIP,
            availableSlots: Math.max(0, MAX_PROVIDERS_PER_ZIP - currentCount),
            maxCount: MAX_PROVIDERS_PER_ZIP,
          };
        });
        const currentCount = Math.max(...capacityByService.map((capacity) => capacity.currentCount));
        const availableSlots = Math.min(...capacityByService.map((capacity) => capacity.availableSlots));
        const isFull = capacityByService.some((capacity) => capacity.isFull);

        return {
          ...zip,
          capacityByService,
          currentCount,
          isFull,
          availableSlots,
          maxCount: MAX_PROVIDERS_PER_ZIP
        };
      });

      res.json({
        centerZip: centerZipData,
        radiusMiles: radiusMilesNum,
        zipCodes: zipCodesWithCapacity
      });
    } catch (error) {
      console.error("Error fetching nearby zips:", error);
      res.status(500).json({ error: "Failed to fetch nearby zip codes" });
    }
  });

  // Check zip code capacity for a specific service
  app.get("/api/check-zip-capacity", async (req, res): Promise<void> => {
    try {
      const { zipCode, serviceId } = req.query;

      if (!zipCode || !serviceId) {
        res.status(400).json({ error: "zipCode and serviceId are required" });
        return;
      }

      const id = Number(serviceId);
      if (!Number.isSafeInteger(id) || id <= 0) {
        res.status(400).json({ error: "serviceId must be a positive integer" });
        return;
      }
      const taken = await countTakenSlots(db, [id], [zipCode as string]);
      const currentCount = taken.get(slotKey(id, zipCode as string)) ?? 0;

      res.json({
        isFull: currentCount >= MAX_PROVIDERS_PER_ZIP,
        currentCount,
        maxCount: MAX_PROVIDERS_PER_ZIP,
        availableSlots: Math.max(0, MAX_PROVIDERS_PER_ZIP - currentCount)
      });
    } catch (error) {
      console.error("Error checking zip capacity:", error);
      res.status(500).json({ error: "Failed to check capacity" });
    }
  });

  // Price of a selection before registering; full ZIPs are waitlisted and not charged.
  app.get("/api/quote", async (req, res): Promise<void> => {
    try {
      const serviceIds = [...new Set(String(req.query.serviceIds ?? "").split(",").map(Number))];
      const zipCodeList = [...new Set(String(req.query.zipCodes ?? "").split(","))];
      if (
        serviceIds.some((id) => !Number.isSafeInteger(id) || id <= 0) ||
        zipCodeList.length > 12 ||
        zipCodeList.some((zip) => !/^\d{5}$/.test(zip))
      ) {
        res.status(400).json({ error: "serviceIds and up to 12 zipCodes are required" });
        return;
      }
      res.json(await quoteSelection(db, serviceIds, zipCodeList));
    } catch (error) {
      console.error("Error quoting registration:", error);
      res.status(500).json({ error: "Failed to calculate the price" });
    }
  });

  // Add to waitlist when zip code is full
  app.post("/api/waitlist", async (req, res): Promise<void> => {
    try {
      const { zipCode, serviceId, providerServiceId } = req.body;

      if (!zipCode || !serviceId) {
        res.status(400).json({ error: "zipCode and serviceId are required" });
        return;
      }

      // For now, just acknowledge the waitlist request
      // In a real implementation, we'd store the provider's info and notify them when space opens
      res.json({
        success: true,
        message: `Added to waitlist for zip code ${zipCode}`
      });
    } catch (error) {
      console.error("Error adding to waitlist:", error);
      res.status(500).json({ error: "Failed to add to waitlist" });
    }
  });

  // Create Stripe subscription with embedded payment (replaces checkout session)
  app.post("/api/create-subscription", async (req, res): Promise<void> => {
    try {
      const {
        providerId,
        email,
        companyName
      } = req.body;

      if (!providerId || !email) {
        res.status(400).json({ error: "Missing required fields" });
        return;
      }

      const [provider] = await db
        .select()
        .from(providers)
        .where(and(eq(providers.id, providerId), eq(providers.status, 'pending_payment')));
      if (!provider) {
        res.status(404).json({ error: "Provider not found or already activated" });
        return;
      }

      // The charge is always calculated here, never taken from the browser.
      const quote = await quoteProvider(provider.id);
      if (quote.billableCount === 0) {
        res.status(400).json({ error: "All selected ZIP codes are waitlisted. There is nothing to pay." });
        return;
      }
      const isPromotionalPricing = provider.isPromotionalPricing === true;
      const amount = isPromotionalPricing ? quote.promotionalAnnualCost : quote.monthlyCost;

      // Create or retrieve Stripe customer
      const customers = await stripe!.customers.list({
        email: email,
        limit: 1
      });

      let customerId: string;
      if (customers.data.length > 0) {
        customerId = customers.data[0].id;
      } else {
        const customer = await stripe!.customers.create({
          email: email,
          name: companyName,
          metadata: {
            providerId: providerId.toString()
          }
        });
        customerId = customer.id;
      }

      // Create price based on pricing plan
      // - For promotional: monthlyCost * 6 (6 months paid annually)
      // - For monthly: monthlyCost (monthly subscription)
      let priceId: string;
      
      if (isPromotionalPricing) {
        // 1-year commitment with 6 months free (50% discount)
        // Amount is already the annual charge (6 months worth)
        const price = await stripe!.prices.create({
          currency: 'usd',
          product_data: {
            name: '1 Year Service Provider Subscription',
            metadata: {
              description: '6 months free promotion - Q1 & Q3 free, Q2 & Q4 paid'
            }
          },
          unit_amount: Math.round(amount * 100), // Convert to cents
          recurring: {
            interval: 'year',
          },
        });
        priceId = price.id;
      } else {
        // Monthly subscription - amount is monthly charge
        const price = await stripe!.prices.create({
          currency: 'usd',
          product_data: {
            name: 'Monthly Service Provider Subscription',
            metadata: {
              description: 'Month-to-month service coverage'
            }
          },
          unit_amount: Math.round(amount * 100), // Convert to cents
          recurring: {
            interval: 'month',
          },
        });
        priceId = price.id;
      }

      // Create standalone PaymentIntent for the subscription amount
      // This avoids issues with Stripe's subscription invoice payment intent creation
      const paymentIntent = await stripe!.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: 'usd',
        customer: customerId,
        // @ts-expect-error valid for the pinned API version, absent from the SDK types
        payment_method_types: ['card'],
        metadata: {
          providerId: providerId.toString(),
          isPromotionalPricing: isPromotionalPricing ? 'true' : 'false',
          subscriptionType: isPromotionalPricing ? 'annual_promotional' : 'monthly',
        },
        description: isPromotionalPricing 
          ? `1-Year Subscription (6 months paid, Q1 & Q3 free)`
          : `Monthly Subscription`,
      });

      console.log("PaymentIntent created:", paymentIntent.id);

      // Update provider with customer ID and pending payment status
      await db.update(providers)
        .set({
          stripeCustomerId: customerId,
          subscriptionStatus: 'incomplete', // Will be updated to 'active' when payment succeeds
        })
        .where(eq(providers.id, providerId));

      const clientSecret = paymentIntent.client_secret;
      
      if (!clientSecret) {
        console.error("Failed to get client secret from PaymentIntent");
        throw new Error("Failed to get client secret");
      }

      console.log("Client secret obtained successfully");

      res.json({ 
        paymentIntentId: paymentIntent.id,
        clientSecret: clientSecret,
        customerId: customerId,
        amount
      });
    } catch (error) {
      console.error("Error creating subscription:", error);
      res.status(500).json({ error: "Failed to create subscription" });
    }
  });

  // Stripe webhook handler for subscription events
  app.post("/api/stripe-webhook", async (req, res): Promise<void> => {
    const sig = req.headers['stripe-signature'] as string;
    
    let event;
    try {
      // In production, you would verify the webhook signature
      event = req.body;
    } catch (err) {
      console.error("Webhook signature verification failed:", err);
      res.status(400).send(`Webhook Error: ${err}`);
      return;
    }

    // Handle the event
    switch (event.type) {
      case 'checkout.session.completed':
        const session = event.data.object;
        const providerId = parseInt(session.metadata.providerId);
        const subscriptionId = session.subscription;
        const customerId = session.customer;

        // Update provider with Stripe customer and subscription IDs
        await db.update(providers)
          .set({
            stripeCustomerId: customerId as string,
            stripeSubscriptionId: subscriptionId as string,
            subscriptionStatus: 'active',
            subscriptionStartDate: new Date(),
          })
          .where(eq(providers.id, providerId));
        
        console.log(`Provider ${providerId} subscription activated`);
        break;

      case 'payment_intent.succeeded':
        // Handle successful embedded payment
        const paymentIntent = event.data.object;
        
        // Get providerId from metadata
        const providerIdFromPayment = paymentIntent.metadata?.providerId;
        
        if (providerIdFromPayment) {
          const provId = parseInt(providerIdFromPayment);
          
          // Update provider status to active
          await db.update(providers)
            .set({
              subscriptionStatus: 'active',
              subscriptionStartDate: new Date(),
            })
            .where(eq(providers.id, provId));
          
          console.log(`✅ Provider ${provId} payment succeeded - subscription activated`);
        } else {
          console.log('⚠️ payment_intent.succeeded event received but no providerId in metadata');
        }
        break;

      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        const subscription = event.data.object;
        const customer = subscription.customer;
        
        // Find provider by customer ID
        const [provider] = await db
          .select()
          .from(providers)
          .where(eq(providers.stripeCustomerId, customer as string));

        if (provider) {
          await db.update(providers)
            .set({
              subscriptionStatus: subscription.status,
            })
            .where(eq(providers.id, provider.id));
          
          console.log(`Provider ${provider.id} subscription status: ${subscription.status}`);
        }
        break;

      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    res.json({ received: true });
  });

  // Complete provider registration
  app.post("/api/register", async (req, res): Promise<void> => {
    try {
      const {
        companyName,
        contactName,
        email,
        phone,
        addressStreet,
        addressCity,
        addressZip,
        primaryServiceZip,
        serviceZipCodes, // Array of { serviceId, zipCodes[] }
        isPromotionalPricing,
        acknowledgedWaitlist // "serviceId:zipCode" entries the provider was shown as full
      } = req.body;

      // Validate required fields
      if (!companyName || !contactName || !email || !phone || !addressStreet || !addressCity || !addressZip || !primaryServiceZip || !serviceZipCodes) {
        res.status(400).json({ error: "Missing required fields" });
        return;
      }
      if (
        typeof addressZip !== "string" ||
        !/^\d{5}$/.test(addressZip) ||
        typeof primaryServiceZip !== "string" ||
        !/^\d{5}$/.test(primaryServiceZip)
      ) {
        res.status(400).json({ error: "Address and primary service ZIP codes must be 5 digits" });
        return;
      }
      if (!Array.isArray(serviceZipCodes) || serviceZipCodes.length === 0) {
        res.status(400).json({ error: "At least one service and coverage area are required" });
        return;
      }

      const firstCoverage = serviceZipCodes[0]?.zipCodes;
      if (
        !Array.isArray(firstCoverage) ||
        firstCoverage.length < 3 ||
        firstCoverage.length > 12 ||
        firstCoverage.some((zipCode: unknown) => typeof zipCode !== "string" || !/^\d{5}$/.test(zipCode)) ||
        new Set(firstCoverage).size !== firstCoverage.length
      ) {
        res.status(400).json({ error: "Choose between 3 and 12 unique valid coverage ZIP codes" });
        return;
      }
      const requestedServiceIds = serviceZipCodes.map((serviceData: { serviceId?: unknown }) => serviceData?.serviceId);
      if (
        requestedServiceIds.some((serviceId: unknown) => !Number.isSafeInteger(serviceId) || Number(serviceId) <= 0) ||
        new Set(requestedServiceIds).size !== requestedServiceIds.length
      ) {
        res.status(400).json({ error: "Service selections must contain unique valid service IDs" });
        return;
      }
      const coverageMatchesForEveryService = serviceZipCodes.every((serviceData: { zipCodes?: unknown }) =>
        Array.isArray(serviceData?.zipCodes) &&
        serviceData.zipCodes.length === firstCoverage.length &&
        serviceData.zipCodes.every((zipCode: unknown, index: number) => zipCode === firstCoverage[index])
      );
      if (!coverageMatchesForEveryService) {
        res.status(400).json({ error: "All selected services must use the same coverage ZIP codes" });
        return;
      }

      const zipCodesToValidate = [...new Set([addressZip, primaryServiceZip, ...firstCoverage])];
      const existingZipCodes = await db
        .select({ zipCode: zipCodes.zipCode })
        .from(zipCodes)
        .where(inArray(zipCodes.zipCode, zipCodesToValidate));
      if (existingZipCodes.length !== zipCodesToValidate.length) {
        res.status(400).json({ error: "Address, primary service, and coverage ZIP codes must exist in the ZIP database" });
        return;
      }

      const existingServices = await db
        .select({ id: services.id })
        .from(services)
        .where(inArray(services.id, requestedServiceIds as number[]));
      if (existingServices.length !== requestedServiceIds.length) {
        res.status(400).json({ error: "One or more selected services were not found" });
        return;
      }

      // Validate no PO Box
      const poBoxPattern = /\b(p\.?\s*o\.?|post\s+office)\s*(box|bin)?\b/i;
      if (poBoxPattern.test(addressStreet)) {
        res.status(400).json({ error: "PO Boxes are not allowed. Please provide a physical street address." });
        return;
      }

      // Check if in beta mode (no payment required)
      const isBetaMode = process.env.BETA_MODE === 'true';

      const [duplicate] = await db
        .select({ id: providers.id })
        .from(providers)
        .where(eq(providers.email, email));
      if (duplicate) {
        res.status(409).json({
          error: "This email is already registered. Use the activation page to finish payment, or contact support."
        });
        return;
      }

      // Wrap entire registration in a transaction to prevent race conditions
      const result = await db.transaction(async (tx) => {
        const serviceIds = requestedServiceIds as number[];

        // Advisory locks serialize registrations per (service, ZIP), even when no rows exist yet.
        // Lock ID = serviceId * 100000 + ZIP (assumes serviceId < 100,000). Sorted to avoid deadlocks.
        const lockIds = serviceIds
          .flatMap((serviceId) => firstCoverage.map((zip: string) => serviceId * 100000 + parseInt(zip)))
          .sort((a, b) => a - b);
        for (const lockId of lockIds) {
          await tx.execute(sql`SELECT pg_advisory_xact_lock(${lockId})`);
        }

        const quote = await quoteSelection(tx, serviceIds, firstCoverage);
        const waitlisted = new Set(quote.waitlisted.map((item) => slotKey(item.serviceId, item.zipCode)));
        const acknowledged = new Set(Array.isArray(acknowledgedWaitlist) ? acknowledgedWaitlist : []);
        // Save nothing unless the provider saw exactly the ZIPs (and so the price) that apply now.
        if (waitlisted.size !== acknowledged.size || [...waitlisted].some((key) => !acknowledged.has(key))) {
          return { quoteChanged: true as const, quote };
        }

        // Create provider
        const [provider] = await tx.insert(providers).values({
          companyName,
          contactName,
          email,
          phone,
          addressStreet,
          addressCity,
          addressZip,
          primaryServiceZip,
          status: isBetaMode ? 'pending_payment' : 'pending_payment', // Will be 'active' after payment
          isPromotionalPricing: isPromotionalPricing || false,
          subscriptionStatus: isBetaMode ? null : 'pending' // Will be updated after Stripe payment
        }).returning();

        // Create provider services and coverage
        for (const serviceData of serviceZipCodes) {
          // Create provider-service relationship
          const [providerService] = await tx.insert(providerServices).values({
            providerId: provider.id,
            serviceId: serviceData.serviceId
          }).returning();

          // Add zip code coverage for this service
          for (const zipCode of serviceData.zipCodes) {
            if (waitlisted.has(slotKey(serviceData.serviceId, zipCode))) {
              await tx.insert(zipCodeWaitlist).values({
                providerServiceId: providerService.id,
                zipCode,
                notified: false
              });
            } else {
              // Unique constraint prevents duplicates
              await tx.insert(serviceCoverage).values({
                providerServiceId: providerService.id,
                zipCode,
                isActive: true
              });
            }
          }
        }

        return { quoteChanged: false as const, providerId: provider.id, quote };
      });

      if (result.quoteChanged) {
        res.status(409).json({
          error: "ZIP code availability changed. Review the updated price and submit again.",
          quoteChanged: true,
          quote: result.quote
        });
        return;
      }

      res.json({
        success: true,
        providerId: result.providerId,
        quote: result.quote,
        isBetaMode,
        message: isBetaMode 
          ? "Registration successful! You'll receive payment instructions when we launch." 
          : "Registration successful. Proceed to payment."
      });
    } catch (error) {
      console.error("Error registering provider:", error);
      
      // Handle database constraint violations
      if (error instanceof Error) {
        // Check for unique constraint violations (Postgres error code 23505)
        if (error.message.includes('unique') || error.message.includes('23505')) {
          res.status(409).json({
            error: "This provider has already registered for this service or zip code combination. Please contact support if you need to modify your registration." 
          });
          return;
        }
        
        // Check for foreign key violations
        if (error.message.includes('foreign key') || error.message.includes('23503')) {
          res.status(422).json({
            error: "Invalid service or zip code. Please ensure you selected valid options." 
          });
          return;
        }
      }
      
      res.status(500).json({ error: "Failed to complete registration. Please try again or contact support." });
    }
  });

  // Lookup provider by email (for activation flow)
  app.get("/api/provider-by-email", async (req, res): Promise<void> => {
    try {
      const { email } = req.query;

      if (!email) {
        res.status(400).json({ error: "Email is required" });
        return;
      }

      // Find provider with pending payment status
      const [provider] = await db
        .select()
        .from(providers)
        .where(
          and(
            eq(providers.email, email as string),
            eq(providers.status, 'pending_payment')
          )
        );

      if (!provider) {
        res.status(404).json({ 
          error: "No pending registration found for this email. Either you've already activated or haven't registered yet." 
        });
        return;
      }

      // Get provider's services and zip codes
      const providerServicesData = await db
        .select({
          serviceId: providerServices.serviceId,
          serviceName: services.name,
          zipCodes: sql<string[]>`array_agg(DISTINCT ${serviceCoverage.zipCode})`
        })
        .from(providerServices)
        .innerJoin(services, eq(providerServices.serviceId, services.id))
        .innerJoin(serviceCoverage, eq(serviceCoverage.providerServiceId, providerServices.id))
        .where(eq(providerServices.providerId, provider.id))
        .groupBy(providerServices.serviceId, services.name);

      // Calculate total zip codes
      const allZipCodes = new Set();
      providerServicesData.forEach(ps => {
        ps.zipCodes.forEach(zip => allZipCodes.add(zip));
      });

      res.json({
        provider: {
          id: provider.id,
          companyName: provider.companyName,
          contactName: provider.contactName,
          email: provider.email,
          addressStreet: provider.addressStreet,
          addressCity: provider.addressCity,
          addressZip: provider.addressZip,
          isPromotionalPricing: provider.isPromotionalPricing
        },
        services: providerServicesData,
        totalServices: providerServicesData.length,
        totalZipCodes: allZipCodes.size,
        quote: await quoteProvider(provider.id)
      });
    } catch (error) {
      console.error("Error looking up provider:", error);
      res.status(500).json({ error: "Failed to lookup provider" });
    }
  });

  // Activate provider account with payment
  app.post("/api/activate-payment", async (req, res): Promise<void> => {
    try {
      const {
        providerId,
        email,
        companyName
      } = req.body;

      if (!providerId || !email) {
        res.status(400).json({ error: "Missing required fields" });
        return;
      }

      // Verify provider exists and is pending payment
      const [provider] = await db
        .select()
        .from(providers)
        .where(
          and(
            eq(providers.id, providerId),
            eq(providers.status, 'pending_payment')
          )
        );

      if (!provider) {
        res.status(404).json({ error: "Provider not found or already activated" });
        return;
      }

      const quote = await quoteProvider(provider.id);
      if (quote.billableCount === 0) {
        res.status(400).json({ error: "All selected ZIP codes are waitlisted. There is nothing to pay." });
        return;
      }
      const amount = provider.isPromotionalPricing ? quote.promotionalAnnualCost : quote.monthlyCost;

      // Create or retrieve Stripe customer
      const customers = await stripe!.customers.list({
        email: email,
        limit: 1
      });

      let customerId: string;
      if (customers.data.length > 0) {
        customerId = customers.data[0].id;
      } else {
        const customer = await stripe!.customers.create({
          email: email,
          name: companyName,
          metadata: {
            providerId: providerId.toString()
          }
        });
        customerId = customer.id;
      }

      // Create PaymentIntent for activation
      const paymentIntent = await stripe!.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: 'usd',
        customer: customerId,
        // @ts-expect-error valid for the pinned API version, absent from the SDK types
        payment_method_types: ['card'],
        metadata: {
          providerId: providerId.toString(),
          activationPayment: 'true',
          isPromotionalPricing: provider.isPromotionalPricing ? 'true' : 'false',
        },
        description: `Account Activation - ${companyName}`,
      });

      // Update provider with Stripe customer ID
      await db.update(providers)
        .set({
          stripeCustomerId: customerId,
        })
        .where(eq(providers.id, providerId));

      res.json({
        clientSecret: paymentIntent.client_secret,
        customerId,
        amount
      });
    } catch (error) {
      console.error("Error creating activation payment:", error);
      res.status(500).json({ error: "Failed to create activation payment" });
    }
  });

  // Update provider status to active after successful payment (webhook or direct call)
  app.post("/api/activate-provider", async (req, res): Promise<void> => {
    try {
      const { providerId } = req.body;

      if (!providerId) {
        res.status(400).json({ error: "Provider ID is required" });
        return;
      }

      await db.update(providers)
        .set({
          status: 'active',
          subscriptionStatus: 'active',
          subscriptionStartDate: new Date()
        })
        .where(eq(providers.id, providerId));

      res.json({ success: true, message: "Provider activated successfully" });
    } catch (error) {
      console.error("Error activating provider:", error);
      res.status(500).json({ error: "Failed to activate provider" });
    }
  });

  // Admin endpoint to get all providers with statistics
  app.get("/api/admin/providers", async (req, res) => {
    try {
      const allProviders = await db
        .select({
          id: providers.id,
          companyName: providers.companyName,
          contactName: providers.contactName,
          email: providers.email,
          phone: providers.phone,
          addressStreet: providers.addressStreet,
          addressCity: providers.addressCity,
          addressZip: providers.addressZip,
          primaryServiceZip: providers.primaryServiceZip,
          status: providers.status,
          subscriptionStatus: providers.subscriptionStatus,
          createdAt: providers.createdAt,
        })
        .from(providers)
        .orderBy(providers.createdAt);

      // Get service and zip code counts for each provider
      const providersWithCounts = await Promise.all(
        allProviders.map(async (provider) => {
          const serviceCount = await db
            .select({ count: sql<number>`count(*)` })
            .from(providerServices)
            .where(eq(providerServices.providerId, provider.id));

          const zipCodeCount = await db
            .select({ count: sql<number>`count(distinct ${serviceCoverage.zipCode})` })
            .from(serviceCoverage)
            .innerJoin(providerServices, eq(serviceCoverage.providerServiceId, providerServices.id))
            .where(eq(providerServices.providerId, provider.id));

          return {
            ...provider,
            serviceCount: Number(serviceCount[0]?.count || 0),
            zipCodeCount: Number(zipCodeCount[0]?.count || 0),
          };
        })
      );

      res.json(providersWithCounts);
    } catch (error) {
      console.error("Error fetching admin providers:", error);
      res.status(500).json({ error: "Failed to fetch providers" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
