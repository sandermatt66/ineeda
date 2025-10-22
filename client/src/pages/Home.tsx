import { HeroSearch } from "@/components/HeroSearch";
import { TrustSection } from "@/components/TrustSection";
import { HowItWorks } from "@/components/HowItWorks";
import { ProviderCard } from "@/components/ProviderCard";

export default function Home() {
  const mockProviders = [
    {
      name: "ABC Plumbing Services",
      serviceTypes: ["Plumbing", "Emergency Repairs"],
      zipCodes: ["90210", "90211", "90212"],
      phone: "(555) 123-4567",
      verified: true,
    },
    {
      name: "Elite Legal Associates",
      serviceTypes: ["Family Law", "Real Estate Law"],
      zipCodes: ["90210", "90213", "90214"],
      phone: "(555) 234-5678",
      verified: true,
    },
    {
      name: "ProBuild Contractors",
      serviceTypes: ["General Contracting", "Remodeling"],
      zipCodes: ["90211", "90212", "90215"],
      phone: "(555) 345-6789",
      verified: true,
    },
  ];

  return (
    <div>
      <HeroSearch />
      <TrustSection />
      <HowItWorks />
      
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">
            Featured Service Providers
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {mockProviders.map((provider, index) => (
              <ProviderCard key={index} {...provider} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
