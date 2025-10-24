import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, Phone, Mail, ArrowLeft } from "lucide-react";

interface Provider {
  id: number;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  distance: number;
  city: string;
  state: string;
  coverageZipCodes: string[];
}

interface SearchResults {
  providers: Provider[];
  searchZipCode: string;
  serviceName: string;
  radiusMiles: number;
  nearbyZipCodes: number;
}

export default function SearchResults() {
  const [, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const zipCode = searchParams.get("zipCode") || "";
  const serviceType = searchParams.get("serviceType") || "";

  const { data, isLoading, error } = useQuery<SearchResults>({
    queryKey: ['/api/search', zipCode, serviceType],
    queryFn: async () => {
      const params = new URLSearchParams({ zipCode, serviceType });
      const res = await fetch(`/api/search?${params.toString()}`);
      if (!res.ok) {
        throw new Error('Failed to fetch search results');
      }
      return res.json();
    },
    enabled: !!zipCode && !!serviceType,
  });

  if (!zipCode || !serviceType) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Invalid Search</h1>
          <p className="text-muted-foreground mb-6">Please provide a zip code and service type</p>
          <Button onClick={() => setLocation("/")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Home
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-12">
        <Button 
          variant="ghost" 
          onClick={() => setLocation("/")}
          className="mb-6"
          data-testid="button-back-home"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          New Search
        </Button>

        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-2">
            {data?.serviceName || serviceType} Providers
          </h1>
          <p className="text-lg text-muted-foreground">
            Near {zipCode} (within {data?.radiusMiles || 10} miles)
          </p>
        </div>

        {isLoading && (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            <p className="mt-4 text-muted-foreground">Searching for providers...</p>
          </div>
        )}

        {error && (
          <Card className="bg-destructive/10 border-destructive">
            <CardContent className="pt-6">
              <p className="text-destructive">
                Error loading results. Please try again.
              </p>
            </CardContent>
          </Card>
        )}

        {data && !isLoading && (
          <>
            {data.providers.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <h2 className="text-2xl font-semibold mb-2">No Providers Found</h2>
                  <p className="text-muted-foreground mb-6">
                    We couldn't find any {data.serviceName} providers near {zipCode}.
                  </p>
                  <p className="text-sm text-muted-foreground mb-6">
                    We searched {data.nearbyZipCodes} nearby zip codes within {data.radiusMiles} miles.
                  </p>
                  <div className="space-y-2">
                    <p className="text-sm font-medium">You can:</p>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Try a different zip code</li>
                      <li>• Search for a different service</li>
                      <li>• Contact us to request coverage in your area</li>
                    </ul>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <>
                <div className="mb-6">
                  <p className="text-sm text-muted-foreground">
                    Found {data.providers.length} provider{data.providers.length !== 1 ? 's' : ''} • 
                    Searched {data.nearbyZipCodes} nearby zip codes
                  </p>
                </div>

                <div className="grid gap-6">
                  {data.providers.map((provider) => (
                    <Card key={provider.id} className="hover-elevate">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="text-2xl mb-1">{provider.companyName}</CardTitle>
                            <p className="text-sm text-muted-foreground">{provider.contactName}</p>
                          </div>
                          <Badge variant="secondary" className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {provider.distance} miles
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="flex flex-wrap gap-4">
                          <div className="flex items-center gap-2 text-sm">
                            <Phone className="h-4 w-4 text-muted-foreground" />
                            <a href={`tel:${provider.phone}`} className="hover:text-primary">
                              {provider.phone}
                            </a>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            <a href={`mailto:${provider.email}`} className="hover:text-primary">
                              {provider.email}
                            </a>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            <span>{provider.city}, {provider.state}</span>
                          </div>
                        </div>

                        {provider.coverageZipCodes.length > 1 && (
                          <div>
                            <p className="text-xs text-muted-foreground mb-2">
                              Also serves: {provider.coverageZipCodes.filter(z => z !== zipCode).slice(0, 5).join(", ")}
                              {provider.coverageZipCodes.length > 6 && ` +${provider.coverageZipCodes.length - 6} more`}
                            </p>
                          </div>
                        )}

                        <div className="flex gap-2 pt-2">
                          <Button asChild className="flex-1">
                            <a href={`tel:${provider.phone}`}>Call Now</a>
                          </Button>
                          <Button variant="outline" asChild className="flex-1">
                            <a href={`mailto:${provider.email}`}>Send Email</a>
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        <div className="mt-12 text-center p-6 bg-muted rounded-lg">
          <h3 className="text-lg font-semibold mb-2">Are you a service provider?</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Join our network and connect with customers in your area
          </p>
          <Button asChild>
            <a href="/register">Register as Provider</a>
          </Button>
        </div>
      </div>
    </div>
  );
}
