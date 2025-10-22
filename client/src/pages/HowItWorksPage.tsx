import { HowItWorks } from "@/components/HowItWorks";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="py-20">
        <div className="container mx-auto px-4 text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">
            How TrustedMatch Works
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Connecting you with verified service providers has never been easier
          </p>
        </div>

        <HowItWorks />

        <div className="container mx-auto px-4 mt-20">
          <div className="max-w-4xl mx-auto">
            <div className="bg-card rounded-lg border p-8 text-center">
              <h2 className="text-2xl font-bold mb-4">Ready to Get Started?</h2>
              <p className="text-muted-foreground mb-6">
                Find trusted service providers in your area today
              </p>
              <div className="flex gap-4 justify-center flex-wrap">
                <Button size="lg" asChild>
                  <Link href="/">Find a Provider</Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/register">Register as Provider</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
