import searchIcon from "@assets/serviceseek icon_1761152449818.png";
import matchIcon from "@assets/download_1761167753494.png";
import connectIcon from "@assets/download (2)_1761168173597.png";

export function HowItWorks() {
  const steps = [
    {
      image: searchIcon,
      title: "Search",
      description: "Enter your zip code and the type of service you need",
    },
    {
      image: matchIcon,
      title: "Match",
      description: "We show you verified providers in your area",
    },
    {
      image: connectIcon,
      title: "Connect",
      description: "Reach out directly to providers that fit your needs",
    },
  ];

  return (
    <section className="py-20">
      <div className="container mx-auto px-4">
        <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">
          How It Works
        </h2>

        <div className="grid md:grid-cols-3 gap-12 max-w-5xl mx-auto">
          {steps.map((step, index) => (
            <div key={index} className="text-center relative">
              <div className="inline-flex items-center justify-center w-24 h-24 mb-6">
                <img src={step.image} alt={step.title} className="w-24 h-24 object-contain" />
              </div>
              <h3 className="text-2xl font-semibold mb-3">{step.title}</h3>
              <p className="text-muted-foreground leading-relaxed">{step.description}</p>
              {index < steps.length - 1 && (
                <div className="hidden md:block absolute top-12 left-[60%] w-[80%] border-t-2 border-dashed border-muted" />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
