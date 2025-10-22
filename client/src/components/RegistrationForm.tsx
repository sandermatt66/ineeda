import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { X, Plus } from "lucide-react";

export function RegistrationForm() {
  const [step, setStep] = useState(1);
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [zipCodes, setZipCodes] = useState<string[]>([]);
  const [currentZip, setCurrentZip] = useState("");

  const services = ["Plumber", "Electrician", "Lawyer", "Contractor", "Roofer", "Mechanic", "HVAC", "Landscaper"];

  const toggleService = (service: string) => {
    setSelectedServices(prev =>
      prev.includes(service) ? prev.filter(s => s !== service) : [...prev, service]
    );
  };

  const addZipCode = () => {
    if (currentZip && zipCodes.length < 9 && !zipCodes.includes(currentZip)) {
      setZipCodes([...zipCodes, currentZip]);
      setCurrentZip("");
    }
  };

  const removeZipCode = (zip: string) => {
    setZipCodes(zipCodes.filter(z => z !== zip));
  };

  const totalCost = zipCodes.length * 50;

  return (
    <div className="max-w-3xl mx-auto">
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
          <span>Service Areas</span>
          <span>Payment</span>
        </div>
      </div>

      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Company Information</CardTitle>
            <CardDescription>Tell us about your business</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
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
            <div>
              <Label>Services Offered</Label>
              <div className="grid grid-cols-2 gap-3 mt-2">
                {services.map((service) => (
                  <div key={service} className="flex items-center gap-2">
                    <Checkbox
                      id={service}
                      checked={selectedServices.includes(service)}
                      onCheckedChange={() => toggleService(service)}
                      data-testid={`checkbox-${service.toLowerCase()}`}
                    />
                    <Label htmlFor={service} className="cursor-pointer">{service}</Label>
                  </div>
                ))}
              </div>
            </div>
            <Button onClick={() => setStep(2)} className="w-full" data-testid="button-next-step">
              Continue to Service Areas
            </Button>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Service Areas</CardTitle>
            <CardDescription>Select 3-9 zip codes where you provide services</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Add Zip Code</Label>
              <div className="flex gap-2 mt-2">
                <Input
                  value={currentZip}
                  onChange={(e) => setCurrentZip(e.target.value)}
                  placeholder="Enter zip code"
                  maxLength={5}
                  data-testid="input-zipcode-add"
                />
                <Button
                  onClick={addZipCode}
                  disabled={zipCodes.length >= 9 || !currentZip}
                  data-testid="button-add-zipcode"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                {zipCodes.length}/9 zip codes selected (minimum 3 required)
              </p>
            </div>

            {zipCodes.length > 0 && (
              <div>
                <Label>Selected Zip Codes</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {zipCodes.map((zip) => (
                    <Badge key={zip} variant="secondary" className="gap-1 pr-1">
                      {zip}
                      <button
                        onClick={() => removeZipCode(zip)}
                        className="hover-elevate rounded-full p-0.5"
                        data-testid={`button-remove-${zip}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t">
              <div className="flex justify-between items-center mb-4">
                <span className="font-semibold">Monthly Cost:</span>
                <span className="text-2xl font-bold text-primary">${totalCost}/month</span>
              </div>
              <p className="text-sm text-muted-foreground">
                $50 per zip code × {zipCodes.length} zip codes
              </p>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep(1)} className="w-full">
                Back
              </Button>
              <Button
                onClick={() => setStep(3)}
                disabled={zipCodes.length < 3}
                className="w-full"
                data-testid="button-continue-payment"
              >
                Continue to Payment
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>Payment Information</CardTitle>
            <CardDescription>Secure payment powered by Stripe</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-muted p-6 rounded-md text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <div className="h-8 w-8 bg-primary/20 rounded flex items-center justify-center">
                  <span className="text-xl">🔒</span>
                </div>
                <span className="font-semibold">Processing securely...</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Stripe payment integration would be configured here
              </p>
            </div>

            <div className="border-t pt-4">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Service Areas:</span>
                  <span className="font-medium">{zipCodes.length} zip codes</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Rate:</span>
                  <span className="font-medium">$50/month per zip code</span>
                </div>
                <div className="flex justify-between text-lg font-semibold pt-2 border-t">
                  <span>Total:</span>
                  <span className="text-primary">${totalCost}/month</span>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep(2)} className="w-full">
                Back
              </Button>
              <Button className="w-full" data-testid="button-complete-registration">
                Complete Registration
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
