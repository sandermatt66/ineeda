import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2, Clock } from "lucide-react";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";

export default function RegistrationSuccess() {
  const [, setLocation] = useLocation();
  const [isVerifying, setIsVerifying] = useState(true);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const searchParams = new URLSearchParams(window.location.search);
  const paymentIntent = searchParams.get("payment_intent");
  const redirectStatus = searchParams.get("redirect_status");
  const isBetaMode = searchParams.get("beta") === "true";

  useEffect(() => {
    if (isBetaMode) {
      const timer = setTimeout(() => setIsVerifying(false), 1500);
      return () => clearTimeout(timer);
    }
    if (!paymentIntent || redirectStatus !== "succeeded") return undefined;

    // The server checks with Stripe; the address bar alone proves nothing.
    setIsVerifying(true);
    apiRequest("POST", "/api/activate-provider", { paymentIntentId: paymentIntent })
      .then(() => setIsConfirmed(true))
      .catch((error) => console.error("Error activating provider:", error))
      .finally(() => setIsVerifying(false));
    return undefined;
  }, [paymentIntent, redirectStatus, isBetaMode, attempt]);

  // Invalid session - not beta and no valid payment
  if (!isBetaMode && (!paymentIntent || redirectStatus !== "succeeded")) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="max-w-md w-full mx-4">
          <CardContent className="pt-6 text-center">
            <p className="text-muted-foreground">Invalid session. Please try again.</p>
            <Button onClick={() => setLocation("/register")} className="mt-4" data-testid="button-back-registration">
              Back to Registration
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Beta Mode Success
  if (isBetaMode) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-2xl w-full">
          <CardHeader className="text-center">
            {isVerifying ? (
              <>
                <div className="flex justify-center mb-4">
                  <Loader2 className="h-16 w-16 text-primary animate-spin" />
                </div>
                <CardTitle className="text-2xl">Processing Registration...</CardTitle>
              </>
            ) : (
              <>
                <div className="flex justify-center mb-4">
                  <div className="rounded-full bg-green-100 dark:bg-green-900 p-4">
                    <CheckCircle2 className="h-16 w-16 text-green-600 dark:text-green-400" />
                  </div>
                </div>
                <CardTitle className="text-3xl mb-2">Registration Complete!</CardTitle>
              </>
            )}
          </CardHeader>
          
          {!isVerifying && (
            <CardContent className="space-y-6">
              <div className="text-center space-y-2">
                <p className="text-lg">
                  Thank you for joining our beta program!
                </p>
                <p className="text-muted-foreground">
                  Your registration has been saved. Since you're part of our beta launch, payment has been skipped for now.
                </p>
              </div>

              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 p-6 rounded-lg space-y-3">
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                  <h3 className="font-semibold text-lg text-yellow-900 dark:text-yellow-100">Action Required</h3>
                </div>
                <p className="text-sm text-yellow-800 dark:text-yellow-200">
                  To activate your account and start appearing in search results, you'll need to complete payment. 
                  We'll send you an activation email when we're ready to launch.
                </p>
              </div>

              <div className="bg-muted p-6 rounded-lg space-y-3">
                <h3 className="font-semibold text-lg">What Happens Next?</h3>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                    <span>You'll receive an email with instructions to activate your account</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                    <span>Visit the activation page to complete payment when you're ready</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                    <span>Once activated, you'll appear in search results for your selected services</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                    <span>Start receiving customer inquiries via phone and email</span>
                  </li>
                </ul>
              </div>

              <div className="bg-primary/10 border border-primary/20 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">Your Registration Details:</h4>
                <ul className="text-sm space-y-1 text-muted-foreground">
                  <li>• Status: Pending Payment</li>
                  <li>• Your profile is saved and ready to activate</li>
                  <li>• Account will be visible to customers after activation</li>
                </ul>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <Button 
                  onClick={() => setLocation("/")} 
                  className="flex-1"
                  data-testid="button-home"
                >
                  Go to Home
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setLocation("/activate")} 
                  className="flex-1"
                  data-testid="button-activate-now"
                >
                  Activate Now
                </Button>
              </div>
            </CardContent>
          )}
        </Card>
      </div>
    );
  }

  if (!isVerifying && !isConfirmed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <Clock className="h-16 w-16 text-muted-foreground" />
            </div>
            <CardTitle className="text-2xl">Payment Not Confirmed Yet</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-center">
            <p className="text-muted-foreground" data-testid="text-payment-unconfirmed">
              We couldn't confirm your payment, so your account is not shown as active. Please don't pay
              again. Try checking once more, or contact support if this continues.
            </p>
            <Button onClick={() => setAttempt((n) => n + 1)} className="w-full" data-testid="button-check-payment">
              Check Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Standard Payment Success
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="max-w-2xl w-full">
        <CardHeader className="text-center">
          {isVerifying ? (
            <>
              <div className="flex justify-center mb-4">
                <Loader2 className="h-16 w-16 text-primary animate-spin" />
              </div>
              <CardTitle className="text-2xl">Verifying Payment...</CardTitle>
            </>
          ) : (
            <>
              <div className="flex justify-center mb-4">
                <div className="rounded-full bg-green-100 dark:bg-green-900 p-4">
                  <CheckCircle2 className="h-16 w-16 text-green-600 dark:text-green-400" />
                </div>
              </div>
              <CardTitle className="text-3xl mb-2">Registration Complete!</CardTitle>
            </>
          )}
        </CardHeader>
        
        {!isVerifying && (
          <CardContent className="space-y-6">
            <div className="text-center space-y-2">
              <p className="text-lg">
                Thank you for joining our network of trusted service providers!
              </p>
              <p className="text-muted-foreground">
                Your subscription is now active and you'll start appearing in search results for your selected service areas.
              </p>
            </div>

            <div className="bg-muted p-6 rounded-lg space-y-3">
              <h3 className="font-semibold text-lg">What's Next?</h3>
              <ul className="space-y-2 text-sm">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>You'll receive a confirmation email with your subscription details</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>Your profile is now visible to customers in your service areas</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>Start receiving customer inquiries via phone and email</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>Manage your subscription anytime through Stripe's customer portal</span>
                </li>
              </ul>
            </div>

            <div className="bg-primary/10 border border-primary/20 p-4 rounded-lg">
              <h4 className="font-semibold mb-2">Remember:</h4>
              <ul className="text-sm space-y-1 text-muted-foreground">
                <li>• We never sell your data to third parties</li>
                <li>• All providers in our network are verified</li>
                <li>• You can update your service areas anytime</li>
              </ul>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              <Button 
                onClick={() => setLocation("/")} 
                className="flex-1"
                data-testid="button-home"
              >
                Go to Home
              </Button>
              <Button 
                variant="outline" 
                onClick={() => window.location.href = "https://billing.stripe.com/p/login/test_00000000000000"} 
                className="flex-1"
                data-testid="button-manage-subscription"
              >
                Manage Subscription
              </Button>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
