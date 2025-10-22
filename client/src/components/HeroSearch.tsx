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

        <div className="max-w-5xl mx-auto bg-black/40 backdrop-blur-sm p-8 rounded-lg shadow-2xl">
          <div className="flex gap-4 mb-6 flex-wrap lg:flex-nowrap">
            <div className="flex-1 min-w-[200px]">
              <Input
                type="text"
                placeholder="Enter ZIP code"
                value={zipCode}
                onChange={(e) => setZipCode(e.target.value)}
                className="h-14 text-lg bg-white dark:bg-white text-foreground dark:text-foreground border-0"
                data-testid="input-zipcode"
              />
            </div>
            <div className="relative flex-1 min-w-[200px]">
              <div className="relative">
                <Input
                  type="text"
                  placeholder="Select service type..."
                  value={serviceType}
                  onChange={(e) => handleServiceTypeChange(e.target.value)}
                  onFocus={() => setShowDropdown(true)}
                  className="h-14 text-lg bg-white dark:bg-white text-foreground dark:text-foreground border-0"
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
              className="h-14 px-10 text-lg bg-[#1e40af] hover:bg-[#1e3a8a] dark:bg-[#1e40af] dark:hover:bg-[#1e3a8a]"
              onClick={handleSearch}
              data-testid="button-search"
            >
              <Search className="mr-2 h-5 w-5" />
              Search
            </Button>
          </div>

          <div className="mt-8">
            <div className="flex items-center justify-center gap-3 mb-4 flex-wrap">
              <span className="text-white/90 font-medium">Popular:</span>
              {["Lawyer", "Plumber", "Electrician", "Accountant"].map((service) => (
                <button
                  key={service}
                  onClick={() => {
                    setServiceType(service);
                    setShowDropdown(false);
                  }}
                  className="px-5 py-2 bg-white/90 hover:bg-white text-foreground rounded-full text-sm font-medium hover-elevate active-elevate-2"
                  data-testid={`button-popular-${service.toLowerCase()}`}
                >
                  {service}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 text-center">
          <p className="text-primary-foreground text-lg font-medium mb-8">
            Your data is never sold. All service providers are real, vetted, and available to serve you.
          </p>
        </div>

        <div className="max-w-3xl mx-auto bg-card p-8 rounded-lg shadow-lg border">
          <div className="text-center">
            <h3 className="text-2xl font-bold mb-4">Are you a Service Provider?</h3>
            <p className="text-muted-foreground mb-6">
              Join our network and connect with customers in your area. Simple pricing at $50/month per zip code.
            </p>
            <Button size="lg" asChild data-testid="button-provider-registration">
              <a href="/register">Register Your Business</a>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
