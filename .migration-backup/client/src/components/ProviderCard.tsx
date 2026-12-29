import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BadgeCheck, MapPin, Phone } from "lucide-react";

interface ProviderCardProps {
  name: string;
  serviceTypes: string[];
  zipCodes: string[];
  phone: string;
  verified: boolean;
}

export function ProviderCard({ name, serviceTypes, zipCodes, phone, verified }: ProviderCardProps) {
  return (
    <Card className="hover-elevate transition-all">
      <CardHeader>
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <h3 className="text-xl font-semibold" data-testid={`text-provider-name`}>{name}</h3>
          {verified && (
            <Badge variant="secondary" className="bg-chart-2/10 text-chart-2 border-chart-2/20">
              <BadgeCheck className="h-3 w-3 mr-1" />
              Verified
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="text-sm text-muted-foreground mb-2">Services</p>
          <div className="flex flex-wrap gap-2">
            {serviceTypes.map((service) => (
              <Badge key={service} variant="secondary">{service}</Badge>
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm text-muted-foreground mb-2">Service Areas</p>
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="h-4 w-4 text-primary" />
            <span>{zipCodes.join(", ")}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Phone className="h-4 w-4 text-primary" />
          <span>{phone}</span>
        </div>
      </CardContent>
      <CardFooter>
        <Button className="w-full" data-testid="button-contact-provider">Contact Provider</Button>
      </CardFooter>
    </Card>
  );
}
