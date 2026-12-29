import { RegistrationForm } from "@/components/RegistrationForm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Shield, TrendingUp, DollarSign } from "lucide-react";

export default function Register() {
  const benefits = [
    {
      icon: Users,
      title: "Connect with Local Customers",
      description: "Get matched with customers actively looking for your services in your area",
    },
    {
      icon: Shield,
      title: "Build Trust & Credibility",
      description: "Display your verified badge and build trust with potential customers",
    },
    {
      icon: TrendingUp,
      title: "Grow Your Business",
      description: "Expand your service area and reach more customers with flexible zip code coverage",
    },
    {
      icon: DollarSign,
      title: "Affordable & Transparent",
      description: "Simple pricing at $10/month per zip code. No hidden fees or commissions",
    },
  ];

  return (
    <div className="py-12 bg-background min-h-screen">
      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-12 max-w-7xl mx-auto">
          {/* Left Column - Why Choose */}
          <div>
            <h1 className="text-3xl md:text-4xl font-bold mb-8">
              Why Choose 'I Need A...'
            </h1>
            
            <div className="space-y-6">
              {benefits.map((benefit, index) => (
                <Card key={index}>
                  <CardHeader>
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <benefit.icon className="h-6 w-6 text-primary" />
                      </div>
                      <CardTitle className="text-xl">{benefit.title}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">{benefit.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="mt-8 p-6 bg-accent/30 rounded-lg">
              <h3 className="text-2xl font-bold mb-2">Simple Pricing</h3>
              <div className="text-4xl font-bold text-primary mb-2">$10</div>
              <p className="text-muted-foreground">per zip code, per month</p>
              <p className="text-sm text-muted-foreground mt-2">Choose 3-12 zip codes to cover your service area</p>
            </div>
          </div>

          {/* Right Column - Registration Form */}
          <div>
            <h2 className="text-3xl font-bold mb-8">Register Your Business</h2>
            <RegistrationForm />
          </div>
        </div>
      </div>
    </div>
  );
}
