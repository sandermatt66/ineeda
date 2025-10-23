import type { Express } from "express";
import { createServer, type Server } from "http";
import { db } from "./db";
import { services, serviceCoverage, zipCodeWaitlist, providers, providerServices, zipCodes } from "@shared/schema";
import { eq, and, sql, inArray } from "drizzle-orm";
import { findZipCodesWithinRadiusWithDistances } from "./utils/proximity";

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Search for providers by zip code and service type
  app.get("/api/search", async (req, res) => {
    try {
      const { zipCode, serviceType } = req.query;

      if (!zipCode || !serviceType) {
        return res.status(400).json({ error: "zipCode and serviceType are required" });
      }

      // Find the service by value (URL-friendly name)
      const [service] = await db
        .select()
        .from(services)
        .where(eq(services.value, serviceType as string));

      if (!service) {
        return res.status(404).json({ error: "Service not found" });
      }

      // Find all zip codes within 10 miles
      const nearbyZips = await findZipCodesWithinRadiusWithDistances(zipCode as string, 10);
      const zipCodeList = nearbyZips.map(z => z.zipCode);

      if (zipCodeList.length === 0) {
        return res.json({ providers: [], searchZipCode: zipCode });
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
            eq(providers.subscriptionStatus, 'active')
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

      // Convert to array and sort by distance
      const results = Array.from(providerMap.values())
        .sort((a, b) => a.distance - b.distance);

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

  // Check zip code capacity for a specific service
  app.get("/api/check-zip-capacity", async (req, res) => {
    try {
      const { zipCode, serviceId } = req.query;

      if (!zipCode || !serviceId) {
        return res.status(400).json({ error: "zipCode and serviceId are required" });
      }

      // Count active providers for this service-zip combination
      const result = await db
        .select({ count: sql<number>`count(*)` })
        .from(serviceCoverage)
        .innerJoin(providerServices, eq(serviceCoverage.providerServiceId, providerServices.id))
        .where(
          and(
            eq(serviceCoverage.zipCode, zipCode as string),
            eq(providerServices.serviceId, parseInt(serviceId as string)),
            eq(serviceCoverage.isActive, true)
          )
        );

      const currentCount = Number(result[0]?.count || 0);
      const isFull = currentCount >= 3;

      res.json({
        isFull,
        currentCount,
        maxCount: 3,
        availableSlots: Math.max(0, 3 - currentCount)
      });
    } catch (error) {
      console.error("Error checking zip capacity:", error);
      res.status(500).json({ error: "Failed to check capacity" });
    }
  });

  // Add to waitlist when zip code is full
  app.post("/api/waitlist", async (req, res) => {
    try {
      const { zipCode, serviceId, providerServiceId } = req.body;

      if (!zipCode || !serviceId) {
        return res.status(400).json({ error: "zipCode and serviceId are required" });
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

  // Complete provider registration
  app.post("/api/register", async (req, res) => {
    try {
      const {
        companyName,
        contactName,
        email,
        phone,
        serviceZipCodes, // Array of { serviceId, zipCodes[] }
        isPromotionalPricing
      } = req.body;

      // Validate required fields
      if (!companyName || !contactName || !email || !phone || !serviceZipCodes) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      // Wrap entire registration in a transaction to prevent race conditions
      const result = await db.transaction(async (tx) => {
        // Create provider
        const [provider] = await tx.insert(providers).values({
          companyName,
          contactName,
          email,
          phone,
          isPromotionalPricing: isPromotionalPricing || false,
          subscriptionStatus: 'pending' // Will be updated after Stripe payment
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
            // Use PostgreSQL advisory lock to serialize access per (serviceId, zipCode)
            // This prevents race conditions even when no rows exist yet
            // Lock ID calculation: (serviceId * 100000) + zipCode
            // Assumption: serviceId < 100,000 and zipCode is a 5-digit number (max 99999)
            // This ensures unique lock IDs for each (service, zip) combination
            // Example: serviceId=5, zipCode=90210 → lockId = 590210
            const lockId = (serviceData.serviceId * 100000) + parseInt(zipCode);
            
            // Acquire advisory lock for this (service, zip) combination
            // This blocks concurrent transactions, preventing them from bypassing the 3-provider limit
            await tx.execute(sql`SELECT pg_advisory_xact_lock(${lockId})`);

            // Now count existing providers for this service+zip
            const existingCoverage = await tx
              .select({
                id: serviceCoverage.id,
                providerServiceId: serviceCoverage.providerServiceId
              })
              .from(serviceCoverage)
              .innerJoin(providerServices, eq(serviceCoverage.providerServiceId, providerServices.id))
              .where(
                and(
                  eq(serviceCoverage.zipCode, zipCode),
                  eq(providerServices.serviceId, serviceData.serviceId),
                  eq(serviceCoverage.isActive, true)
                )
              );

            const currentCount = existingCoverage.length;

            if (currentCount < 3) {
              // Add coverage - unique constraint prevents duplicates
              await tx.insert(serviceCoverage).values({
                providerServiceId: providerService.id,
                zipCode,
                isActive: true
              });
            } else {
              // Add to waitlist
              await tx.insert(zipCodeWaitlist).values({
                providerServiceId: providerService.id,
                zipCode,
                notified: false
              });
            }
          }
        }

        return { providerId: provider.id };
      });

      res.json({
        success: true,
        providerId: result.providerId,
        message: "Registration successful. Proceed to payment."
      });
    } catch (error) {
      console.error("Error registering provider:", error);
      
      // Handle database constraint violations
      if (error instanceof Error) {
        // Check for unique constraint violations (Postgres error code 23505)
        if (error.message.includes('unique') || error.message.includes('23505')) {
          return res.status(409).json({ 
            error: "This provider has already registered for this service or zip code combination. Please contact support if you need to modify your registration." 
          });
        }
        
        // Check for foreign key violations
        if (error.message.includes('foreign key') || error.message.includes('23503')) {
          return res.status(422).json({ 
            error: "Invalid service or zip code. Please ensure you selected valid options." 
          });
        }
      }
      
      res.status(500).json({ error: "Failed to complete registration. Please try again or contact support." });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
