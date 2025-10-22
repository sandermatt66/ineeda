import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Wrench, Briefcase, Hammer, Home, Scale, Car, Lightbulb, Droplet, Wind, Calculator, Paintbrush, TreePine, Hammer as Construction, Heart, Camera, BookOpen, Shield, Baby } from "lucide-react";
import heroImage from "@assets/generated_images/Woman_shaking_hands_with_service_provider_66d39d75.png";

const SERVICE_TYPES = [
  { value: "lawyer", label: "Lawyer", icon: Scale },
  { value: "plumber", label: "Plumber", icon: Wrench },
  { value: "electrician", label: "Electrician", icon: Lightbulb },
  { value: "accountant", label: "Accountant", icon: Calculator },
  { value: "contractor", label: "Contractor", icon: Hammer },
  { value: "hvac", label: "HVAC Technician", icon: Wind },
  { value: "roofer", label: "Roofer", icon: Home },
  { value: "mechanic", label: "Mechanic", icon: Car },
  { value: "painter", label: "Painter", icon: Paintbrush },
  { value: "landscaper", label: "Landscaper", icon: TreePine },
  { value: "carpenter", label: "Carpenter", icon: Construction },
  { value: "doctor", label: "Doctor", icon: Heart },
  { value: "photographer", label: "Photographer", icon: Camera },
  { value: "tutor", label: "Tutor", icon: BookOpen },
  { value: "insurance", label: "Insurance Agent", icon: Shield },
  { value: "childcare", label: "Childcare Provider", icon: Baby },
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

        <div className="max-w-4xl mx-auto bg-background p-8 rounded-lg shadow-2xl">
          <div className="flex gap-4 mb-6 flex-wrap lg:flex-nowrap">
            <div className="flex-1 min-w-[200px]">
              <Input
                type="text"
                placeholder="Zip Code"
                value={zipCode}
                onChange={(e) => setZipCode(e.target.value)}
                className="h-12 text-lg"
                data-testid="input-zipcode"
              />
            </div>
            <div className="relative flex-1 min-w-[200px]">
              <div className="relative">
                <Input
                  type="text"
                  placeholder="Service (e.g., Plumber, Lawyer...)"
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
            <Button
              size="lg"
              className="h-12 px-8 text-lg"
              onClick={handleSearch}
              data-testid="button-search"
            >
              <Search className="mr-2 h-5 w-5" />
              Search
            </Button>
          </div>

          <div className="border-t pt-6">
            <p className="text-sm text-muted-foreground mb-3">Popular Services:</p>
            <div className="flex flex-wrap gap-2">
              {["Lawyer", "Plumber", "Electrician", "Accountant", "HVAC Technician", "Contractor"].map((service) => (
                <Button
                  key={service}
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setServiceType(service);
                    setShowDropdown(false);
                  }}
                  data-testid={`button-popular-${service.toLowerCase()}`}
                >
                  {service}
                </Button>
              ))}
            </div>
          </div>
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
