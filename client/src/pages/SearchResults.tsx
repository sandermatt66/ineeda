import { useState } from "react";
import { ProviderCard } from "@/components/ProviderCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, SlidersHorizontal } from "lucide-react";

export default function SearchResults() {
  const [zipCode, setZipCode] = useState("90210");
  const [serviceType, setServiceType] = useState("Plumber");

  const mockResults = [
    {
      name: "ABC Plumbing Services",
      serviceTypes: ["Plumbing", "Emergency Repairs", "Water Heaters"],
      zipCodes: ["90210", "90211", "90212"],
      phone: "(555) 123-4567",
      verified: true,
    },
    {
      name: "Quick Fix Plumbing",
      serviceTypes: ["Plumbing", "Drain Cleaning"],
      zipCodes: ["90210", "90209", "90211"],
      phone: "(555) 234-5678",
      verified: true,
    },
    {
      name: "Master Plumbers Inc",
      serviceTypes: ["Plumbing", "Repiping", "Emergency Repairs"],
      zipCodes: ["90210", "90212", "90213"],
      phone: "(555) 345-6789",
      verified: true,
    },
    {
      name: "24/7 Plumbing Solutions",
      serviceTypes: ["Plumbing", "Emergency Service"],
      zipCodes: ["90210", "90211"],
      phone: "(555) 456-7890",
      verified: true,
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-card border-b py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-3xl font-bold mb-6">
              {mockResults.length} Providers Found
            </h1>
            <div className="flex gap-4 flex-wrap">
              <div className="flex-1 min-w-[200px]">
                <Input
                  type="text"
                  placeholder="Zip code"
                  value={zipCode}
                  onChange={(e) => setZipCode(e.target.value)}
                  data-testid="input-search-zipcode"
                />
              </div>
              <div className="flex-1 min-w-[200px]">
                <Input
                  type="text"
                  placeholder="Service type"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  data-testid="input-search-service"
                />
              </div>
              <Button data-testid="button-search-results">
                <Search className="h-4 w-4 mr-2" />
                Search
              </Button>
              <Button variant="outline" data-testid="button-filters">
                <SlidersHorizontal className="h-4 w-4 mr-2" />
                Filters
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mockResults.map((provider, index) => (
            <ProviderCard key={index} {...provider} />
          ))}
        </div>
      </div>
    </div>
  );
}
