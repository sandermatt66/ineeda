import { Shield, Lock, BadgeCheck } from "lucide-react";

export function TrustSection() {
  return (
    <section className="py-20 bg-accent/30">
      <div className="container mx-auto px-4">
        <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">
          Your Privacy & Trust Matter
        </h2>

        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
              <Shield className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-3">Your Data, Your Privacy</h3>
            <p className="text-muted-foreground leading-relaxed">
              We never sell your personal information. Your search history and contact details stay completely private.
            </p>
          </div>

          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
              <BadgeCheck className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-3">Thoroughly Vetted</h3>
            <p className="text-muted-foreground leading-relaxed">
              Every service provider goes through our comprehensive verification process before being approved.
            </p>
          </div>

          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
              <Lock className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-3">Real Businesses</h3>
            <p className="text-muted-foreground leading-relaxed">
              No data miners or fake listings. Only legitimate, local businesses committed to serving your community.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
