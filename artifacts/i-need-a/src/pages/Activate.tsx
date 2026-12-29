import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import EmbeddedPaymentForm from "@/components/EmbeddedPaymentForm";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";

interface ProviderData {
  provider: {
    id: number;
    companyName: string;
    contactName: string;
    email: string;
    addressStreet: string;
    addressCity: string;
    addressZip: string;
    isPromotionalPricing: boolean;
  };
  services: Array<{
    serviceId: number;
    serviceName: string;
    zipCodes: string[];
  }>;
  totalServices: number;
  totalZipCodes: number;
  quote: {
    billableCount: number;
    monthlyCost: number;
    promotionalAnnualCost: number;
    waitlisted: Array<{ serviceId: number; zipCode: string }>;
  };
}

export default function Activate() {
  const [location] = useLocation();
  const [email, setEmail] = useState("");
  const [lookupAttempted, setLookupAttempted] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Pre-fill email from URL query parameter if present
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const emailParam = params.get('email');
    if (emailParam) {
      setEmail(emailParam);
      // Automatically trigger lookup if email is provided
      setLookupAttempted(true);
    }
  }, [location]);

  const { data: providerData, error, isLoading } = useQuery<ProviderData>({
    queryKey: [`/api/provider-by-email?email=${email}`],
    enabled: lookupAttempted && !!email,
    retry: false,
  });

  const handleLookup = () => {
    if (email) {
      setLookupAttempted(true);
    }
  };

  const handleProceedToPayment = async () => {
    if (!providerData) return;
    
    setIsProcessing(true);
    try {
      const response = await apiRequest("POST", "/api/activate-payment", {
        providerId: providerData.provider.id,
        email: providerData.provider.email,
        companyName: providerData.provider.companyName
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || "Failed to create payment");
      }
      
      setClientSecret(data.clientSecret);
    } catch (err) {
      console.error("Payment initialization error:", err);
    } finally {
      setIsProcessing(false);
    }
  };

  const monthlyCost = providerData?.quote.monthlyCost ?? 0;

  const amount = providerData?.provider.isPromotionalPricing
    ? providerData.quote.promotionalAnnualCost
    : monthlyCost;

  return (
    <div className="min-h-screen bg-background py-12">
      <div className="container mx-auto px-4 max-w-3xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-4">Activate Your Account</h1>
          <p className="text-muted-foreground text-lg">
            Enter your email to activate your provider account and start receiving customer inquiries
          </p>
        </div>

        {!providerData && !clientSecret && (
          <Card>
            <CardHeader>
              <CardTitle>Find Your Registration</CardTitle>
              <CardDescription>
                Enter the email address you used when registering
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setLookupAttempted(false);
                  }}
                  data-testid="input-activation-email"
                  onKeyDown={(e) => e.key === 'Enter' && handleLookup()}
                />
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    {error instanceof Error ? error.message : "No pending registration found for this email"}
                  </AlertDescription>
                </Alert>
              )}

              <Button 
                onClick={handleLookup} 
                disabled={!email || isLoading}
                className="w-full"
                data-testid="button-lookup-provider"
              >
                {isLoading ? "Looking up..." : "Continue"}
              </Button>
            </CardContent>
          </Card>
        )}

        {providerData && !clientSecret && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  Registration Found
                </CardTitle>
                <CardDescription>
                  Review your registration details below
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Company:</span>
                    <p className="font-medium">{providerData.provider.companyName}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Contact:</span>
                    <p className="font-medium">{providerData.provider.contactName}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Services:</span>
                    <p className="font-medium">{providerData.totalServices} service{providerData.totalServices > 1 ? 's' : ''}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Coverage:</span>
                    <p className="font-medium">{providerData.totalZipCodes} zip code{providerData.totalZipCodes > 1 ? 's' : ''}</p>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <h3 className="font-semibold mb-2">Services Offered:</h3>
                  <div className="flex flex-wrap gap-2">
                    {providerData.services.map((service) => (
                      <span key={service.serviceId} className="bg-primary/10 text-primary px-3 py-1 rounded-full text-sm">
                        {service.serviceName}
                      </span>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Payment Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Monthly Cost:</span>
                    <span className="font-medium">${monthlyCost}/month</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {providerData.quote.billableCount} covered service–ZIP combination{providerData.quote.billableCount === 1 ? '' : 's'} × $10
                  </p>
                  {providerData.quote.waitlisted.length > 0 && (
                    <p className="text-sm" data-testid="text-waitlisted-zips">
                      Waitlisted (not charged): {[...new Set(providerData.quote.waitlisted.map((item) => item.zipCode))].join(", ")}
                    </p>
                  )}
                </div>

                {providerData.provider.isPromotionalPricing && (
                  <Alert>
                    <CheckCircle2 className="h-4 w-4" />
                    <AlertDescription>
                      <strong>1 Year Commitment - 6 Months Free!</strong>
                      <br />
                      Pay for 6 months, get 12 months of service. Save ${monthlyCost * 6} annually!
                    </AlertDescription>
                  </Alert>
                )}

                <div className="pt-4 border-t">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-semibold">
                      {providerData.provider.isPromotionalPricing ? "Annual Cost:" : "Total Due Today:"}
                    </span>
                    <span className="text-2xl font-bold text-primary">${amount}</span>
                  </div>
                  {providerData.provider.isPromotionalPricing && (
                    <p className="text-sm text-muted-foreground">
                      Billed annually (6 months paid, Q1 & Q3 free)
                    </p>
                  )}
                </div>

                <Button 
                  onClick={handleProceedToPayment}
                  disabled={isProcessing || providerData.quote.billableCount === 0}
                  className="w-full"
                  data-testid="button-proceed-payment"
                >
                  {isProcessing ? "Processing..." : "Proceed to Payment"}
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {clientSecret && providerData && (
          <EmbeddedPaymentForm
            clientSecret={clientSecret}
            amount={amount}
            isPromotionalPricing={providerData.provider.isPromotionalPricing}
            returnUrl={`${window.location.origin}/registration-success?activation=true&providerId=${providerData.provider.id}`}
            billingDetails={{
              name: providerData.provider.contactName,
              address: {
                line1: providerData.provider.addressStreet,
                city: providerData.provider.addressCity,
                postal_code: providerData.provider.addressZip,
                country: 'US',
              }
            }}
            onSuccess={async () => {
              // This won't be called due to redirect, but keeping for completeness
              console.log("Payment confirmed (redirect will happen)");
            }}
          />
        )}
      </div>
    </div>
  );
}
