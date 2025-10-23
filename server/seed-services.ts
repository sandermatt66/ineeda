import { db } from "./db";
import { services } from "@shared/schema";

const SERVICE_TYPES = [
  { name: "Accountant", value: "accountant" },
  { name: "Architect", value: "architect" },
  { name: "Barber/Hair Stylist", value: "barber" },
  { name: "Carpenter", value: "carpenter" },
  { name: "Caterer", value: "caterer" },
  { name: "Chiropractor", value: "chiropractor" },
  { name: "Childcare Provider", value: "childcare" },
  { name: "Cleaning Service", value: "cleaning" },
  { name: "Contractor", value: "contractor" },
  { name: "Dentist", value: "dentist" },
  { name: "Doctor", value: "doctor" },
  { name: "Electrician", value: "electrician" },
  { name: "Event Planner", value: "event-planner" },
  { name: "Financial Advisor", value: "financial-advisor" },
  { name: "Florist", value: "florist" },
  { name: "Handyman", value: "handyman" },
  { name: "HVAC Technician", value: "hvac" },
  { name: "Insurance Agent", value: "insurance" },
  { name: "Interior Designer", value: "interior-designer" },
  { name: "Landscaper", value: "landscaper" },
  { name: "Lawyer", value: "lawyer" },
  { name: "Locksmith", value: "locksmith" },
  { name: "Massage Therapist", value: "massage-therapist" },
  { name: "Mechanic", value: "mechanic" },
  { name: "Moving Service", value: "mover" },
  { name: "Painter", value: "painter" },
  { name: "Pest Control", value: "pest-control" },
  { name: "Personal Trainer", value: "personal-trainer" },
  { name: "Photographer", value: "photographer" },
  { name: "Plumber", value: "plumber" },
  { name: "Real Estate Agent", value: "real-estate" },
  { name: "Roofer", value: "roofer" },
  { name: "Tax Preparer", value: "tax-preparer" },
  { name: "Tutor", value: "tutor" },
  { name: "Veterinarian", value: "veterinarian" },
  { name: "Videographer", value: "videographer" },
  { name: "Web Designer", value: "web-designer" },
  { name: "Window Cleaner", value: "window-cleaner" },
];

async function seedServices() {
  console.log("Seeding services...");
  
  try {
    // Insert all services
    for (const service of SERVICE_TYPES) {
      await db.insert(services).values(service).onConflictDoNothing();
    }
    
    console.log(`✓ Successfully seeded ${SERVICE_TYPES.length} services`);
    process.exit(0);
  } catch (error) {
    console.error("Error seeding services:", error);
    process.exit(1);
  }
}

seedServices();
