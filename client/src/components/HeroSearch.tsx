import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Wrench, Briefcase, Hammer, Home, Scale, Car } from "lucide-react";
import heroImage from "@assets/generated_images/Woman_shaking_hands_with_service_provider_66d39d75.png";

const SERVICE_TYPES = [
  { value: "plumber", label: "Plumber", icon: Wrench },
  { value: "lawyer", label: "Lawyer", icon: Scale },
  { value: "electrician", label: "Electrician", icon: Briefcase },
  { value: "contractor", label: "Contractor", icon: Hammer },
  { value: "roofer", label: "Roofer", icon: Home },
  { value: "mechanic", label: "Mechanic", icon: Car },
];

export function HeroSearch() {
  const [zipCode, setZipCode] = useState("");
  const [serviceType, setServiceType] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [filteredServices, setFilteredServices] = useState(SERVICE_TYPES);

  const handleServiceTypeChange = (value: string) => {
    setServiceType(value);
    setShowDropdown(true);
    const filtered = SERVICE_TYPES.filter((service) =>
      service.label.toLowerCase().includes(value.toLowerCase())
    );
    setFilteredServices(filtered);
  };

  const selectService = (service: typeof SERVICE_TYPES[0]) => {
    setServiceType(service.label);
    setShowDropdown(false);
  };

  const handleSearch = () => {
    console.log("Searching for:", { zipCode, serviceType });
  };

  return (
    <div className="relative min-h-[600px] flex items-center justify-center overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${heroImage})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-foreground/80 to-foreground/40" />

      <div className="relative z-10 container mx-auto px-4 py-20 text-center">
        <h1 className="text-5xl md:text-6xl font-bold mb-6 text-primary-foreground tracking-tight">
          Find Trusted Local Service Providers
        </h1>
        <p className="text-xl md:text-2xl mb-12 text-primary-foreground/90 max-w-2xl mx-auto">
          Connect with vetted professionals in your area. Your data is never sold.
        </p>

        <div className="max-w-4xl mx-auto bg-background/95 backdrop-blur-sm p-8 rounded-lg shadow-2xl">
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium mb-2 text-left">Your Zip Code</label>
              <Input
                type="text"
                placeholder="Enter zip code"
                value={zipCode}
                onChange={(e) => setZipCode(e.target.value)}
                className="h-12 text-lg"
                data-testid="input-zipcode"
              />
            </div>
            <div className="relative">
              <label className="block text-sm font-medium mb-2 text-left">Service Type</label>
              <div className="relative">
                <Input
                  type="text"
                  placeholder="e.g., Plumber, Lawyer..."
                  value={serviceType}
                  onChange={(e) => handleServiceTypeChange(e.target.value)}
                  onFocus={() => setShowDropdown(true)}
                  className="h-12 text-lg"
                  data-testid="input-service-type"
                />
                {showDropdown && filteredServices.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-popover border border-popover-border rounded-md shadow-lg z-50 max-h-60 overflow-auto">
                    {filteredServices.map((service) => (
                      <button
                        key={service.value}
                        onClick={() => selectService(service)}
                        className="w-full px-4 py-3 flex items-center gap-3 hover-elevate active-elevate-2 text-left"
                        data-testid={`option-${service.value}`}
                      >
                        <service.icon className="h-5 w-5 text-primary" />
                        <span>{service.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <Button
            size="lg"
            className="w-full md:w-auto px-12 h-12 text-lg"
            onClick={handleSearch}
            data-testid="button-search"
          >
            <Search className="mr-2 h-5 w-5" />
            Find Providers
          </Button>
        </div>

        <div className="mt-12 flex flex-wrap justify-center gap-8 text-primary-foreground">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-chart-2 flex items-center justify-center">
              <span className="text-white text-xs">✓</span>
            </div>
            <span className="text-sm font-medium">Never Sell Your Data</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-chart-2 flex items-center justify-center">
              <span className="text-white text-xs">✓</span>
            </div>
            <span className="text-sm font-medium">100% Vetted Providers</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-chart-2 flex items-center justify-center">
              <span className="text-white text-xs">✓</span>
            </div>
            <span className="text-sm font-medium">Real Local Businesses</span>
          </div>
        </div>
      </div>
    </div>
  );
}
