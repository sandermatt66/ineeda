import { db } from "../db";
import { zipCodes } from "@shared/schema";
import { eq, sql } from "drizzle-orm";

/**
 * Haversine formula to calculate distance between two points on Earth
 * @param lat1 Latitude of point 1
 * @param lon1 Longitude of point 1
 * @param lat2 Latitude of point 2
 * @param lon2 Longitude of point 2
 * @returns Distance in miles
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 3959; // Earth's radius in miles
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Find all zip codes within a given radius of a target zip code
 * @param targetZipCode The zip code to search from
 * @param radiusMiles Radius in miles (default: 10)
 * @returns Array of zip codes within the radius
 */
export async function findZipCodesWithinRadius(
  targetZipCode: string,
  radiusMiles: number = 10
): Promise<string[]> {
  // First, get the coordinates of the target zip code
  const [targetZip] = await db
    .select()
    .from(zipCodes)
    .where(eq(zipCodes.zipCode, targetZipCode));

  if (!targetZip) {
    throw new Error(`Zip code ${targetZipCode} not found`);
  }

  const targetLat = parseFloat(targetZip.latitude);
  const targetLon = parseFloat(targetZip.longitude);

  // Get all zip codes within a bounding box first (for efficiency)
  // Approximately 1 degree latitude = 69 miles
  // Approximately 1 degree longitude = 54.6 miles at 40° latitude
  const latDelta = radiusMiles / 69;
  const lonDelta = radiusMiles / 54.6;

  const minLat = targetLat - latDelta;
  const maxLat = targetLat + latDelta;
  const minLon = targetLon - lonDelta;
  const maxLon = targetLon + lonDelta;

  // Get all zip codes in the bounding box
  const candidateZips = await db
    .select()
    .from(zipCodes)
    .where(
      sql`${zipCodes.latitude}::numeric BETWEEN ${minLat} AND ${maxLat}
      AND ${zipCodes.longitude}::numeric BETWEEN ${minLon} AND ${maxLon}`
    );

  // Filter by actual distance using Haversine formula
  const nearbyZips = candidateZips
    .map((zip) => {
      const distance = calculateDistance(
        targetLat,
        targetLon,
        parseFloat(zip.latitude),
        parseFloat(zip.longitude)
      );
      return { zipCode: zip.zipCode, distance };
    })
    .filter((zip) => zip.distance <= radiusMiles)
    .sort((a, b) => a.distance - b.distance)
    .map((zip) => zip.zipCode);

  return nearbyZips;
}

/**
 * Find all zip codes within a given radius with their distances
 * @param targetZipCode The zip code to search from
 * @param radiusMiles Radius in miles (default: 10)
 * @returns Array of zip codes with distances
 */
export async function findZipCodesWithinRadiusWithDistances(
  targetZipCode: string,
  radiusMiles: number = 10
): Promise<Array<{ zipCode: string; city: string; state: string; distance: number }>> {
  const [targetZip] = await db
    .select()
    .from(zipCodes)
    .where(eq(zipCodes.zipCode, targetZipCode));

  if (!targetZip) {
    throw new Error(`Zip code ${targetZipCode} not found`);
  }

  const targetLat = parseFloat(targetZip.latitude);
  const targetLon = parseFloat(targetZip.longitude);

  const latDelta = radiusMiles / 69;
  const lonDelta = radiusMiles / 54.6;

  const minLat = targetLat - latDelta;
  const maxLat = targetLat + latDelta;
  const minLon = targetLon - lonDelta;
  const maxLon = targetLon + lonDelta;

  const candidateZips = await db
    .select()
    .from(zipCodes)
    .where(
      sql`${zipCodes.latitude}::numeric BETWEEN ${minLat} AND ${maxLat}
      AND ${zipCodes.longitude}::numeric BETWEEN ${minLon} AND ${maxLon}`
    );

  const nearbyZips = candidateZips
    .map((zip) => {
      const distance = calculateDistance(
        targetLat,
        targetLon,
        parseFloat(zip.latitude),
        parseFloat(zip.longitude)
      );
      return {
        zipCode: zip.zipCode,
        city: zip.city,
        state: zip.state,
        distance: Math.round(distance * 10) / 10, // Round to 1 decimal place
      };
    })
    .filter((zip) => zip.distance <= radiusMiles)
    .sort((a, b) => a.distance - b.distance);

  return nearbyZips;
}
