import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { DollarSign, Users, TrendingUp, Shield } from "lucide-react";

export default function ProvidersPage() {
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
      description: "Simple pricing at $25/month per zip code. No hidden fees or commissions",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-gradient-to-r from-primary to-primary/80 text-primary-foreground py-20">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">
            Grow Your Business with TrustedMatch
          </h1>
          <p className="text-xl mb-8 opacity-90 max-w-2xl mx-auto">
            Join our network of verified service providers and connect with customers who need your expertise
          </p>
          <Button size="lg" variant="secondary" asChild>
            <Link href="/register">Get Started Today</Link>
          </Button>
        </div>
      </div>

      <div className="py-20">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">
            Why Choose TrustedMatch?
          </h2>
          <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            {benefits.map((benefit, index) => (
              <Card key={index}>
                <CardHeader>
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                      <benefit.icon className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle>{benefit.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{benefit.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>

      <div className="py-20 bg-accent/30">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">Simple, Transparent Pricing</h2>
          <div className="text-5xl font-bold text-primary mb-4">$25</div>
          <p className="text-xl text-muted-foreground mb-2">per zip code, per month</p>
          <p className="text-muted-foreground mb-8">Choose 3-9 zip codes to cover your service area</p>
          <Button size="lg" asChild>
            <Link href="/register">Start Registration</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
