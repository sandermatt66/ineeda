import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Wrench, Briefcase, Hammer, Home, Scale, Car, Lightbulb, Droplet, Wind, Calculator, Paintbrush, TreePine, Hammer as Construction, Heart, Camera, BookOpen, Shield, Baby } from "lucide-react";
import heroImage from "@assets/generated_images/Woman_shaking_hands_with_service_provider_66d39d75.png";
import { useLocation } from "wouter";

const SERVICE_TYPES = [
  { value: "accountant", label: "Accountant", icon: Calculator },
  { value: "architect", label: "Architect", icon: Home },
  { value: "barber", label: "Barber/Hair Stylist", icon: Briefcase },
  { value: "carpenter", label: "Carpenter", icon: Construction },
  { value: "caterer", label: "Caterer", icon: Briefcase },
  { value: "chiropractor", label: "Chiropractor", icon: Heart },
  { value: "childcare", label: "Childcare Provider", icon: Baby },
  { value: "cleaning", label: "Cleaning Service", icon: Home },
  { value: "contractor", label: "Contractor", icon: Hammer },
  { value: "dentist", label: "Dentist", icon: Heart },
  { value: "doctor", label: "Doctor", icon: Heart },
  { value: "electrician", label: "Electrician", icon: Lightbulb },
  { value: "event-planner", label: "Event Planner", icon: Briefcase },
  { value: "financial-advisor", label: "Financial Advisor", icon: Calculator },
  { value: "florist", label: "Florist", icon: TreePine },
  { value: "handyman", label: "Handyman", icon: Wrench },
  { value: "hvac", label: "HVAC Technician", icon: Wind },
  { value: "insurance", label: "Insurance Agent", icon: Shield },
  { value: "interior-designer", label: "Interior Designer", icon: Home },
  { value: "landscaper", label: "Landscaper", icon: TreePine },
  { value: "lawyer", label: "Lawyer", icon: Scale },
  { value: "locksmith", label: "Locksmith", icon: Wrench },
  { value: "massage-therapist", label: "Massage Therapist", icon: Heart },
  { value: "mechanic", label: "Mechanic", icon: Car },
  { value: "mover", label: "Moving Service", icon: Briefcase },
  { value: "painter", label: "Painter", icon: Paintbrush },
  { value: "pest-control", label: "Pest Control", icon: Home },
  { value: "personal-trainer", label: "Personal Trainer", icon: Heart },
  { value: "photographer", label: "Photographer", icon: Camera },
  { value: "plumber", label: "Plumber", icon: Wrench },
  { value: "real-estate", label: "Real Estate Agent", icon: Home },
  { value: "roofer", label: "Roofer", icon: Home },
  { value: "tax-preparer", label: "Tax Preparer", icon: Calculator },
  { value: "tutor", label: "Tutor", icon: BookOpen },
  { value: "veterinarian", label: "Veterinarian", icon: Heart },
  { value: "videographer", label: "Videographer", icon: Camera },
  { value: "web-designer", label: "Web Designer", icon: Briefcase },
  { value: "window-cleaner", label: "Window Cleaner", icon: Home },
];

export function HeroSearch() {
  const [, setLocation] = useLocation();
  const [zipCode, setZipCode] = useState("");
  const [serviceType, setServiceType] = useState("");
  const [selectedServiceValue, setSelectedServiceValue] = useState("");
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
    setSelectedServiceValue(service.value);
    setShowDropdown(false);
  };

  const handleSearch = () => {
    if (zipCode && selectedServiceValue) {
      // Navigate to results page with search parameters
      setLocation(`/search?zipCode=${zipCode}&serviceType=${selectedServiceValue}`);
    }
  };
  
  const quickSelectService = (serviceName: string) => {
    const service = SERVICE_TYPES.find(s => s.label === serviceName);
    if (service) {
      setServiceType(service.label);
      setSelectedServiceValue(service.value);
      setShowDropdown(false);
    }
  };

  return (
    <div className="relative min-h-[700px] flex items-end overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${heroImage})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-foreground/80 to-foreground/40" />

      <div className="relative z-10 container mx-auto px-4 py-20 pb-32 text-center w-full">
        <h1 className="text-5xl md:text-6xl font-bold mb-6 text-primary-foreground tracking-tight">
          Trusted Pros. Confident Choices.
        </h1>
        <p className="text-xl md:text-2xl mb-12 text-primary-foreground/90 max-w-2xl mx-auto">
          Every provider is verified, reviewed, and ready to deliver quality you can count on.
        </p>

        <div className="max-w-5xl mx-auto bg-black/30 backdrop-blur-sm p-8 rounded-lg shadow-2xl">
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
            <div className="flex items-center justify-center gap-3 mb-6 flex-wrap">
              <span className="text-white/90 font-medium">Popular:</span>
              {["Lawyer", "Plumber", "Electrician", "Accountant"].map((service) => (
                <button
                  key={service}
                  onClick={() => quickSelectService(service)}
                  className="px-5 py-2 bg-white/20 hover:bg-white/30 text-white rounded-full text-sm font-medium hover-elevate active-elevate-2"
                  data-testid={`button-popular-${service.toLowerCase()}`}
                >
                  {service}
                </button>
              ))}
            </div>
            
            <div className="flex justify-center">
              <Button size="lg" asChild data-testid="button-provider-registration" className="bg-[#1e40af] hover:bg-[#1e3a8a] dark:bg-[#1e40af] dark:hover:bg-[#1e3a8a]">
                <a href="/register">Register as Provider</a>
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-8 text-center">
          <p className="text-primary-foreground text-lg font-medium">
            Your data is never sold. All service providers are real, vetted, and available to serve you.
          </p>
        </div>
      </div>
    </div>
  );
}
