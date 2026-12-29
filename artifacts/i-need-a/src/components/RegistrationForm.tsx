import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import EmbeddedPaymentForm from "./EmbeddedPaymentForm";
import { ZipSelectionDialog } from "./ZipSelectionDialog";

interface Service {
  id: number;
  name: string;
  value: string;
}

interface ServiceZipCodes {
  serviceId: number;
  serviceName: string;
  zipCodes: string[];
}

interface Quote {
  billableCount: number;
  monthlyCost: number;
  promotionalAnnualCost: number;
  waitlisted: Array<{ serviceId: number; zipCode: string }>;
}

interface ZipValidation {
  valid: boolean;
  city?: string;
  state?: string;
  error?: string;
}

export function RegistrationForm() {
  const [step, setStep] = useState(1);
  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [addressStreet, setAddressStreet] = useState("");
  const [addressCity, setAddressCity] = useState("");
  const [addressZip, setAddressZip] = useState("");
  const [primaryServiceZip, setPrimaryServiceZip] = useState("");
  const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>([]);
  const [selectedZipCodes, setSelectedZipCodes] = useState<string[]>([]);
  const [usePromotionalPricing, setUsePromotionalPricing] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  // Server-confirmed price and waitlist, frozen once the registration is saved.
  const [confirmed, setConfirmed] = useState<{ quote: Quote; amount: number } | null>(null);
  const [showZipDialog, setShowZipDialog] = useState(false);
  const [zipValidationError, setZipValidationError] = useState<string | null>(null);
  const lastValidPrimaryZip = useRef<string | null>(null);
  
  const { toast } = useToast();

  const { data: services = [] } = useQuery<Service[]>({
    queryKey: ['/api/services'],
  });

  // Validate zip code exists in database
  const { data: zipValidation, isLoading: isValidatingZip } = useQuery<ZipValidation>({
    queryKey: [`/api/validate-zip?zip=${addressZip}`],
    enabled: addressZip.length === 5,
    retry: false,
  });

  const {
    data: primaryZipValidation,
    isLoading: isValidatingPrimaryZip,
  } = useQuery<ZipValidation>({
    queryKey: [`/api/validate-zip?zip=${primaryServiceZip}`],
    enabled: primaryServiceZip.length === 5,
    retry: false,
  });

  useEffect(() => {
    if (primaryServiceZip.length !== 5 || primaryZipValidation?.valid !== true) return;

    const previousPrimaryZip = lastValidPrimaryZip.current;
    setSelectedZipCodes((current) => {
      if (previousPrimaryZip && previousPrimaryZip !== primaryServiceZip && current.includes(previousPrimaryZip)) {
        return [...new Set(current.map((zip) => zip === previousPrimaryZip ? primaryServiceZip : zip))].slice(0, 12);
      }
      if (!current.includes(primaryServiceZip)) {
        return [primaryServiceZip, ...current].slice(0, 12);
      }
      return current;
    });
    lastValidPrimaryZip.current = primaryServiceZip;
  }, [primaryServiceZip, primaryZipValidation?.valid]);

  // The server decides which ZIPs are full and what gets charged.
  const quoteParams = new URLSearchParams({
    serviceIds: [...selectedServiceIds].sort((a, b) => a - b).join(","),
    zipCodes: selectedZipCodes.join(","),
  }).toString();
  const quoteQuery = useQuery<Quote>({
    queryKey: [`/api/quote?${quoteParams}`],
    enabled: step === 3 && !confirmed && selectedServiceIds.length > 0 &&
      selectedZipCodes.length >= 3 && selectedZipCodes.length <= 12,
    staleTime: 0,
  });
  const quote = confirmed?.quote ?? quoteQuery.data;

  // Mutation to register provider and get provider ID
  const registerMutation = useMutation({
    mutationFn: async () => {
      // Convert to old format for backend compatibility
      const serviceZipCodes: ServiceZipCodes[] = selectedServiceIds.map(serviceId => {
        const service = services.find(s => s.id === serviceId);
        return {
          serviceId,
          serviceName: service?.name || "",
          zipCodes: selectedZipCodes
        };
      });

      // fetch rather than apiRequest, so the body of a 409 response can be read
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
        acknowledgedWaitlist: quote?.waitlisted.map((item) => `${item.serviceId}:${item.zipCode}`),
        companyName,
        contactName,
        email,
        phone,
        addressStreet,
        addressCity,
        addressZip,
        primaryServiceZip,
        serviceZipCodes,
        isPromotionalPricing: usePromotionalPricing
        })
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.quoteChanged) await quoteQuery.refetch();
        throw new Error(data.error || "Registration failed");
      }
      return data;
    }
  });

  // Mutation to create Stripe subscription with embedded payment
  const subscriptionMutation = useMutation({
    mutationFn: async (providerId: number) => {
      const response = await apiRequest("POST", "/api/create-subscription", {
        providerId,
        email,
        companyName
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to create subscription");
      }
      return data;
    }
  });

  const toggleService = (serviceId: number) => {
    setSelectedServiceIds(prev => {
      if (prev.includes(serviceId)) {
        return prev.filter(id => id !== serviceId);
      } else {
        return [...prev, serviceId];
      }
    });
  };

  const billableCount = quote?.billableCount ?? 0;
  const monthlyCost = quote?.monthlyCost ?? 0;
  const nothingToPay = quote !== undefined && billableCount === 0;
  const waitlistByService = selectedServiceIds
    .map((serviceId) => ({
      name: services.find((s) => s.id === serviceId)?.name ?? "Selected service",
      zips: quote?.waitlisted.filter((item) => item.serviceId === serviceId).map((item) => item.zipCode) ?? [],
    }))
    .filter((entry) => entry.zips.length > 0);
  const waitlistNotice = waitlistByService.length > 0 && (
    <Alert data-testid="alert-waitlisted-zips">
      <AlertCircle className="h-4 w-4" />
      <AlertDescription>
        <p className="font-semibold">Some ZIP codes are full. You will not be charged for them.</p>
        {waitlistByService.map((entry) => (
          <p key={entry.name}>Waitlist for {entry.name}: {entry.zips.join(", ")}</p>
        ))}
      </AlertDescription>
    </Alert>
  );

  // Promotional pricing: 6 months free over 1 year (Q1 free, Q2 paid, Q3 free, Q4 paid)
  const promotionalAnnualCost = quote?.promotionalAnnualCost ?? 0; // Only pay for 6 months
  const regularAnnualCost = monthlyCost * 12;
  const annualSavings = regularAnnualCost - promotionalAnnualCost;

  // Check if zip is valid
  const isZipValid = zipValidation && zipValidation.valid === true;
  const isPrimaryServiceZipValid = primaryZipValidation?.valid === true;
  const canProceedToStep2 = companyName && contactName && email && phone && addressStreet && addressCity && addressZip.length === 5 && isZipValid && !isValidatingZip && primaryServiceZip.length === 5 && isPrimaryServiceZipValid && !isValidatingPrimaryZip;
  const canProceedToStep3 = selectedServiceIds.length > 0;

  const handleCompleteRegistration = async () => {
    setIsSubmitting(true);
    try {
      // Step 1: Register the provider
      console.log("Starting registration...");
      const registerData = await registerMutation.mutateAsync();
      console.log("Registration response:", registerData);
      
      if (!registerData.success || !registerData.providerId) {
        throw new Error(registerData.message || "Registration failed");
      }

      // Every ZIP is full: saved to the waitlist, no payment.
      if (registerData.quote.billableCount === 0) {
        setConfirmed({ quote: registerData.quote, amount: 0 });
        setIsSubmitting(false);
        return;
      }

      // Check if in beta mode (no payment required)
      if (registerData.isBetaMode) {
        toast({
          title: "Registration Complete!",
          description: registerData.message || "You'll receive payment instructions when we launch.",
        });
        setIsSubmitting(false);
        // Redirect to success page after 2 seconds
        setTimeout(() => {
          window.location.href = "/registration-success?beta=true";
        }, 2000);
        return;
      }

      // Step 2: Create Stripe subscription and get client secret for embedded payment
      console.log("Creating subscription for provider:", registerData.providerId);
      const subscriptionData = await subscriptionMutation.mutateAsync(registerData.providerId);
      console.log("Subscription response:", subscriptionData);
      
      if (!subscriptionData.clientSecret) {
        console.error("No client secret in subscription data:", subscriptionData);
        throw new Error("Failed to create payment session");
      }

      // Step 3: Show embedded payment form
      setConfirmed({ quote: registerData.quote, amount: subscriptionData.amount });
      setClientSecret(subscriptionData.clientSecret);
      setIsSubmitting(false);
      
      toast({
        title: "Registration Successful",
        description: "Please complete your payment below to activate your subscription.",
      });
    } catch (error) {
      console.error("Registration error:", error);
      toast({
        title: "Registration Failed",
        description: error instanceof Error ? error.message : "Please try again or contact support.",
        variant: "destructive",
      });
      setIsSubmitting(false);
    }
  };

  const handlePaymentSuccess = () => {
    // Payment successful - will be redirected by Stripe
    toast({
      title: "Payment Processing",
      description: "Your payment is being processed. You'll be redirected shortly.",
    });
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                  step >= s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                }`}
              >
                {s}
              </div>
              {s < 3 && (
                <div className={`w-24 h-1 ${step > s ? "bg-primary" : "bg-muted"}`} />
              )}
            </div>
          ))}
        </div>
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>Company Info</span>
          <span>Services</span>
          <span>Payment</span>
        </div>
      </div>

      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Company Information</CardTitle>
            <CardDescription>Tell us about your business</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="company">Company Name</Label>
                <Input
                  id="company"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="ABC Services LLC"
                  data-testid="input-company-name"
                />
              </div>
              <div>
                <Label htmlFor="contact">Contact Name</Label>
                <Input
                  id="contact"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="John Smith"
                  data-testid="input-contact-name"
                />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contact@example.com"
                  data-testid="input-email"
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(555) 123-4567"
                  data-testid="input-phone"
                />
              </div>
            </div>

            <div className="space-y-4 border-t pt-4 mt-4">
              <h3 className="font-semibold text-lg">Primary Business Address</h3>
              <p className="text-sm text-muted-foreground">PO Boxes are not allowed</p>
              
              <div>
                <Label htmlFor="addressStreet">Street Address</Label>
                <Input
                  id="addressStreet"
                  type="text"
                  value={addressStreet}
                  onChange={(e) => {
                    const value = e.target.value;
                    // Check for PO Box patterns
                    const poBoxPattern = /\b(p\.?\s*o\.?|post\s+office)\s*(box|bin)?\b/i;
                    if (poBoxPattern.test(value)) {
                      toast({
                        title: "PO Box Not Allowed",
                        description: "Please enter a physical street address",
                        variant: "destructive"
                      });
                      return;
                    }
                    setAddressStreet(value);
                  }}
                  placeholder="123 Main Street"
                  data-testid="input-address-street"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="addressCity">City</Label>
                  <Input
                    id="addressCity"
                    type="text"
                    value={addressCity}
                    onChange={(e) => setAddressCity(e.target.value)}
                    placeholder="New York"
                    data-testid="input-address-city"
                  />
                </div>
                <div>
                  <Label htmlFor="addressZip">Zip Code</Label>
                  <Input
                    id="addressZip"
                    type="text"
                    value={addressZip}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '').slice(0, 5);
                      setAddressZip(value);
                    }}
                    placeholder="10001"
                    maxLength={5}
                    data-testid="input-address-zip"
                    className={addressZip.length === 5 && zipValidation && !zipValidation.valid ? "border-destructive" : ""}
                  />
                  {addressZip.length === 5 && isValidatingZip && (
                    <p className="text-sm text-muted-foreground mt-1">Validating zip code...</p>
                  )}
                  {addressZip.length === 5 && zipValidation && !zipValidation.valid && (
                    <p className="text-sm text-destructive mt-1">{zipValidation.error || "Invalid zip code"}</p>
                  )}
                  {addressZip.length === 5 && zipValidation && zipValidation.valid && (
                    <p className="text-sm text-green-600 mt-1">✓ {zipValidation.city}, {zipValidation.state}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3 border-t pt-4">
              <div>
                <Label htmlFor="primaryServiceZip">Primary Service ZIP Code</Label>
                <p className="text-sm text-muted-foreground">
                  Where your team primarily provides services. This can differ from your business address.
                </p>
              </div>
              <Input
                id="primaryServiceZip"
                type="text"
                inputMode="numeric"
                value={primaryServiceZip}
                onChange={(event) => {
                  const value = event.target.value.replace(/\D/g, "").slice(0, 5);
                  setPrimaryServiceZip(value);
                }}
                placeholder="10001"
                maxLength={5}
                data-testid="input-primary-service-zip"
                className={primaryServiceZip.length === 5 && primaryZipValidation && !primaryZipValidation.valid ? "border-destructive" : ""}
              />
              {primaryServiceZip.length === 5 && isValidatingPrimaryZip && (
                <p className="text-sm text-muted-foreground">Validating primary service ZIP…</p>
              )}
              {primaryServiceZip.length === 5 && primaryZipValidation && !primaryZipValidation.valid && (
                <p className="text-sm text-destructive">
                  {primaryZipValidation.error || "Invalid ZIP code"}
                </p>
              )}
              {primaryServiceZip.length === 5 && isPrimaryServiceZipValid && (
                <p className="text-sm text-green-600">
                  ✓ {primaryZipValidation.city}, {primaryZipValidation.state}
                </p>
              )}
            </div>

            <Button 
              onClick={() => setStep(2)} 
              className="w-full" 
              disabled={!canProceedToStep2}
              data-testid="button-next-step"
            >
              Continue to Services
            </Button>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Service Selection</CardTitle>
            <CardDescription>
              Select all services you provide. You'll choose your coverage area in the next step.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label className="text-base">Services Offered</Label>
              <p className="text-sm text-muted-foreground mb-3">
                Select all services you provide
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {services.map((service) => (
                  <div key={service.id} className="flex items-center gap-2">
                    <Checkbox
                      id={`service-${service.id}`}
                      checked={selectedServiceIds.includes(service.id)}
                      onCheckedChange={() => toggleService(service.id)}
                      data-testid={`checkbox-${service.value}`}
                    />
                    <Label htmlFor={`service-${service.id}`} className="cursor-pointer text-sm">
                      {service.name}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            {selectedServiceIds.length > 0 && (
              <Alert>
                <CheckCircle2 className="h-4 w-4" />
                <AlertDescription>
                  {selectedServiceIds.length} service{selectedServiceIds.length > 1 ? 's' : ''} selected. 
                  You'll select 3-12 zip codes for coverage in the next step.
                </AlertDescription>
              </Alert>
            )}

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep(1)} className="w-full">
                Back
              </Button>
              <Button
                onClick={() => setStep(3)}
                disabled={!canProceedToStep3}
                className="w-full"
                data-testid="button-next-step"
              >
                Select Service Areas
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 3 && !clientSecret && confirmed?.amount === 0 && (
        <Card>
          <CardHeader>
            <CardTitle>You're on the waitlist</CardTitle>
            <CardDescription>Your registration is saved. You have not been charged.</CardDescription>
          </CardHeader>
          <CardContent>{waitlistNotice}</CardContent>
        </Card>
      )}

      {step === 3 && !clientSecret && confirmed?.amount !== 0 && (
        <Card>
          <CardContent className="space-y-6 pt-6">
            <div className="space-y-4">
              <div className="border-2 border-border rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-lg">Coverage Area</h3>
                    <p className="text-sm text-muted-foreground">Select 3-12 zip codes for all services</p>
                  </div>
                  <Badge variant={selectedZipCodes.length >= 3 && selectedZipCodes.length <= 12 ? "default" : "secondary"} data-testid="badge-zipcode-count">
                    {selectedZipCodes.length}/12 zip codes
                  </Badge>
                </div>
                
                <Button
                  variant="outline"
                  className="w-full"
                  data-testid="button-select-coverage"
                  onClick={() => setShowZipDialog(true)}
                >
                  {selectedZipCodes.length > 0 
                    ? `Change Coverage Area (${selectedZipCodes.length} zips)` 
                    : 'Select Coverage Area'}
                </Button>

                {selectedZipCodes.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2" data-testid="selected-zips-list">
                    {selectedZipCodes.map((zip) => (
                      <Badge key={zip} variant="secondary" className="text-sm">
                        {zip}
                      </Badge>
                    ))}
                  </div>
                )}

                {selectedZipCodes.length > 0 && selectedZipCodes.length < 3 && (
                  <Alert className="mt-3">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Minimum 3 zip codes required
                    </AlertDescription>
                  </Alert>
                )}

                {selectedZipCodes.length > 12 && (
                  <Alert className="mt-3">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Maximum 12 zip codes allowed
                    </AlertDescription>
                  </Alert>
                )}
              </div>

              {quoteQuery.isError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    The price could not be calculated.{" "}
                    <button type="button" className="underline" onClick={() => quoteQuery.refetch()}>Try again</button>
                  </AlertDescription>
                </Alert>
              )}
              {quoteQuery.isLoading && (
                <p className="text-sm text-muted-foreground">Checking availability and price…</p>
              )}
              {quote && selectedZipCodes.length >= 3 && waitlistNotice}

              {quote && selectedZipCodes.length >= 3 && selectedZipCodes.length <= 12 && (
                <div className="pt-4 border-t">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-semibold">Total Monthly Cost:</span>
                    <span className="text-2xl font-bold text-primary">${monthlyCost}/month</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {billableCount} available service–ZIP combination{billableCount === 1 ? '' : 's'} × $10 = ${monthlyCost}/month
                  </p>
                </div>
              )}
            </div>

            {quote && !nothingToPay && selectedZipCodes.length >= 3 && selectedZipCodes.length <= 12 && (
              <>
                <div className="space-y-4 border-t pt-4">
                  <div 
                    className={`border-2 rounded-lg p-4 cursor-pointer transition-colors ${
                      usePromotionalPricing ? 'border-primary bg-primary/5' : 'border-border'
                    }`}
                    onClick={() => setUsePromotionalPricing(true)}
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox 
                        checked={usePromotionalPricing}
                        onCheckedChange={(checked) => setUsePromotionalPricing(!!checked)}
                        data-testid="checkbox-promotional-pricing"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold">1 Year Commitment - 6 Months Free!</h3>
                          <Badge variant="default">RECOMMENDED</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">
                          Pay for only 6 months when you commit to 1 year. Free months: Q1 & Q3.
                        </p>
                        <div className="space-y-1">
                          <div className="flex justify-between text-sm">
                            <span>Annual Total:</span>
                            <span className="font-semibold">${promotionalAnnualCost}</span>
                          </div>
                          <div className="flex justify-between text-sm text-green-600">
                            <span>You Save:</span>
                            <span className="font-semibold">${annualSavings}</span>
                          </div>
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>Effective monthly rate:</span>
                            <span>${(promotionalAnnualCost / 12).toFixed(2)}/month</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div 
                    className={`border-2 rounded-lg p-4 cursor-pointer transition-colors ${
                      !usePromotionalPricing ? 'border-primary bg-primary/5' : 'border-border'
                    }`}
                    onClick={() => setUsePromotionalPricing(false)}
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox 
                        checked={!usePromotionalPricing}
                        onCheckedChange={(checked) => setUsePromotionalPricing(!checked)}
                        data-testid="checkbox-monthly-pricing"
                      />
                      <div className="flex-1">
                        <h3 className="font-semibold mb-1">Monthly Subscription</h3>
                        <p className="text-sm text-muted-foreground mb-2">
                          Pay month-to-month. Cancel anytime.
                        </p>
                        <div className="text-sm">
                          <span className="font-semibold">${monthlyCost}/month</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-muted p-6 rounded-md">
                  <h4 className="font-semibold mb-3">Registration Summary</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Company:</span>
                      <span className="font-medium">{companyName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Primary service ZIP:</span>
                      <span className="font-medium">{primaryServiceZip}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Services:</span>
                      <span className="font-medium">{selectedServiceIds.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Total Zip Codes:</span>
                      <span className="font-medium">{selectedZipCodes.length}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t">
                      <span className="text-muted-foreground">Plan:</span>
                      <span className="font-medium">
                        {usePromotionalPricing ? '1 Year (50% off)' : 'Monthly'}
                      </span>
                    </div>
                    <div className="flex justify-between text-lg font-semibold pt-2 border-t">
                      <span>Amount Due:</span>
                      <span className="text-primary">
                        ${usePromotionalPricing ? promotionalAnnualCost : monthlyCost}
                        {usePromotionalPricing ? '/year' : '/month'}
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep(2)} className="w-full" disabled={isSubmitting} data-testid="button-back-to-step-2">
                Back
              </Button>
              <Button 
                className="w-full" 
                data-testid="button-complete-registration"
                onClick={handleCompleteRegistration}
                disabled={isSubmitting || !quote || quoteQuery.isFetching || selectedZipCodes.length < 3 || selectedZipCodes.length > 12}
              >
                {isSubmitting ? "Processing..." : nothingToPay ? "Join Waitlist (no charge)" : "Complete Registration & Pay"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 3 && clientSecret && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Registration Summary</CardTitle>
              <CardDescription>Review your registration details</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Company:</span>
                  <span className="font-medium">{companyName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Contact:</span>
                  <span className="font-medium">{contactName}</span>
                </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Primary service ZIP:</span>
                      <span className="font-medium">{primaryServiceZip}</span>
                    </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Email:</span>
                  <span className="font-medium">{email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Services:</span>
                  <span className="font-medium">{selectedServiceIds.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Zip Codes:</span>
                  <span className="font-medium">{selectedZipCodes.length}</span>
                </div>
                <div className="flex justify-between pt-2 border-t">
                  <span className="text-muted-foreground">Plan:</span>
                  <span className="font-medium">
                    {usePromotionalPricing ? '1 Year (50% off)' : 'Monthly'}
                  </span>
                </div>
              </div>
              {waitlistNotice && <div className="mt-4">{waitlistNotice}</div>}
            </CardContent>
          </Card>

          <EmbeddedPaymentForm
            clientSecret={clientSecret}
            onSuccess={handlePaymentSuccess}
            amount={confirmed?.amount ?? 0}
            isPromotionalPricing={usePromotionalPricing}
            billingDetails={{
              name: contactName,
              address: {
                line1: addressStreet,
                city: addressCity,
                postal_code: addressZip,
                country: 'US',
              },
            }}
          />
        </div>
      )}

      <ZipSelectionDialog
        open={showZipDialog}
        onOpenChange={setShowZipDialog}
        centerZip={primaryServiceZip}
        services={services.filter((service) => selectedServiceIds.includes(service.id))}
        selectedZipCodes={selectedZipCodes}
        onZipCodesChange={setSelectedZipCodes}
      />
    </div>
  );
}
