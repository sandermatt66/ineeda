import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { AlertCircle, Loader2, Search } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useQuery } from "@tanstack/react-query";

interface Service {
  id: number;
  name: string;
}

interface ServiceCapacity {
  serviceId: number;
  currentCount: number;
  isFull: boolean;
  availableSlots: number;
  maxCount: number;
}

interface NearbyZip {
  zipCode: string;
  city: string;
  state: string;
  distance: number;
  capacityByService: ServiceCapacity[];
  isFull: boolean;
  availableSlots: number;
  currentCount: number;
  maxCount: number;
}

interface NearbyZipResponse {
  centerZip: { zipCode: string; city: string; state: string };
  radiusMiles: number;
  zipCodes: NearbyZip[];
}

interface ZipSelectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  centerZip: string;
  services: Service[];
  selectedZipCodes: string[];
  onZipCodesChange: (zipCodes: string[]) => void;
}

export function ZipSelectionDialog({
  open,
  onOpenChange,
  centerZip,
  services,
  selectedZipCodes,
  onZipCodesChange,
}: ZipSelectionDialogProps) {
  const [tempSelectedZips, setTempSelectedZips] = useState<string[]>(selectedZipCodes);
  const [search, setSearch] = useState("");

  // Sync tempSelectedZips with selectedZipCodes when dialog opens or prop changes
  useEffect(() => {
    if (open) {
      setTempSelectedZips(selectedZipCodes);
    }
  }, [open, selectedZipCodes]);

  const serviceIds = services.map((service) => service.id).sort((a, b) => a - b);
  const nearbyQuery = new URLSearchParams({
    centerZip,
    serviceIds: serviceIds.join(","),
    radiusMiles: "25",
  }).toString();
  const { data, isLoading, isError, error } = useQuery<NearbyZipResponse>({
    queryKey: [`/api/nearby-zips?${nearbyQuery}`],
    enabled: open && centerZip.length === 5 && serviceIds.length > 0,
    staleTime: 0, // capacity changes as other providers register
  });

  const normalizedSearch = search.trim().toLowerCase();
  const matchingZipCodes = (data?.zipCodes ?? []).filter((zip) => {
    if (!normalizedSearch) return true;
    return `${zip.zipCode} ${zip.city} ${zip.state}`.toLowerCase().includes(normalizedSearch);
  });
  const visibleZipCodes = normalizedSearch ? matchingZipCodes : matchingZipCodes.slice(0, 100);
  const serviceNameById = new Map(services.map((service) => [service.id, service.name]));

  const handleSave = () => {
    if (tempSelectedZips.length < 3) {
      return; // Validation prevents this
    }
    onZipCodesChange(tempSelectedZips);
    onOpenChange(false);
  };

  const handleCancel = () => {
    setTempSelectedZips(selectedZipCodes); // Reset to original
    onOpenChange(false);
  };

  // The primary ZIP is pre-selected, and services can change later, so a selected ZIP may be full.
  const fullSelectedZips = tempSelectedZips.filter(
    (zipCode) => data?.zipCodes.find((zip) => zip.zipCode === zipCode)?.isFull,
  );
  const isValid = tempSelectedZips.length >= 3 && tempSelectedZips.length <= 12;
  const toggleZipCode = (zipCode: string) => {
    if (tempSelectedZips.includes(zipCode)) {
      setTempSelectedZips((current) => current.filter((zip) => zip !== zipCode));
      return;
    }
    if (tempSelectedZips.length < 12) {
      setTempSelectedZips((current) => [...current, zipCode]);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Select Your Service Coverage Area</DialogTitle>
          <DialogDescription>
            Choose 3–12 nearby ZIP codes where you offer all selected services. Results are ordered by distance from your primary service ZIP.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {!isValid && tempSelectedZips.length > 0 && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {tempSelectedZips.length < 3
                  ? `Minimum 3 zip codes required (currently ${tempSelectedZips.length})`
                  : `Maximum 12 zip codes allowed (currently ${tempSelectedZips.length})`}
              </AlertDescription>
            </Alert>
          )}

          {fullSelectedZips.length > 0 && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Remove ZIP codes that are at capacity to continue: {fullSelectedZips.join(", ")}
              </AlertDescription>
            </Alert>
          )}

          <div className="flex items-center justify-between">
            <div className="text-sm font-medium">
              Selected: <Badge variant="secondary">{tempSelectedZips.length}/12 zip codes</Badge>
            </div>
            {tempSelectedZips.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setTempSelectedZips([])}
                data-testid="button-clear-all-zips"
              >
                Clear All
              </Button>
            )}
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="pl-9"
              placeholder="Search ZIP code, city, or state"
              aria-label="Search nearby ZIP codes"
              data-testid="input-search-nearby-zips"
            />
          </div>

          {isLoading && (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Finding nearby ZIP codes…
            </div>
          )}
          {isError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {error instanceof Error ? error.message : "Nearby ZIP codes could not be loaded. Please try again."}
              </AlertDescription>
            </Alert>
          )}
          {!isLoading && !isError && (
            <>
              <div className="max-h-[45vh] space-y-2 overflow-y-auto pr-1" data-testid="list-nearby-zips">
                {visibleZipCodes.map((zip) => {
                  const isSelected = tempSelectedZips.includes(zip.zipCode);
                  const disabled = !isSelected && (zip.isFull || tempSelectedZips.length >= 12);
                  const fullServiceNames = zip.capacityByService
                    .filter((capacity) => capacity.isFull)
                    .map((capacity) => serviceNameById.get(capacity.serviceId) ?? "Selected service");

                  return (
                    <label
                      key={zip.zipCode}
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors ${
                        isSelected ? "border-primary bg-primary/5" : "hover:bg-muted/50"
                      } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
                      data-testid={`nearby-zip-${zip.zipCode}`}
                    >
                      <Checkbox
                        checked={isSelected}
                        disabled={disabled}
                        onCheckedChange={() => toggleZipCode(zip.zipCode)}
                        aria-label={`${isSelected ? "Remove" : "Add"} ${zip.zipCode}, ${zip.city}, ${zip.state}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="font-semibold">{zip.zipCode}</span>
                          <span className="text-sm">{zip.city}, {zip.state}</span>
                          <span className="text-xs text-muted-foreground">{Number(zip.distance).toFixed(1)} mi</span>
                        </div>
                        <p className={`mt-1 text-xs ${zip.isFull ? "text-destructive" : "text-muted-foreground"}`}>
                          {zip.isFull
                            ? `At capacity for ${fullServiceNames.join(", ") || "a selected service"}`
                            : `Available · ${zip.availableSlots} spot${zip.availableSlots === 1 ? "" : "s"} per service`}
                        </p>
                      </div>
                      {isSelected && <Badge variant="secondary">Selected</Badge>}
                    </label>
                  );
                })}
                {visibleZipCodes.length === 0 && (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    {data?.zipCodes.length
                      ? "No nearby ZIP codes match your search."
                      : "No ZIP codes were found within 25 miles."}
                  </p>
                )}
              </div>
              {!normalizedSearch && matchingZipCodes.length > 100 && (
                <p className="text-xs text-muted-foreground">
                  Showing the 100 closest ZIP codes. Search to find other nearby areas.
                </p>
              )}
            </>
          )}

          {tempSelectedZips.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Selected ZIP codes</p>
              <div className="flex flex-wrap gap-2">
                {tempSelectedZips.map((zipCode) => {
                  const zip = data?.zipCodes.find((item) => item.zipCode === zipCode);
                  return (
                    <Badge key={zipCode} variant="secondary" className="gap-1">
                      {zip ? `${zip.zipCode} · ${zip.city}` : zipCode}
                      <button
                        type="button"
                        className="ml-1 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        aria-label={`Remove ${zipCode}`}
                        onClick={() => toggleZipCode(zipCode)}
                      >
                        ×
                      </button>
                    </Badge>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={handleCancel}
            data-testid="button-cancel-zip-selection"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={!isValid || fullSelectedZips.length > 0 || isLoading || isError}
            data-testid="button-confirm-zips"
          >
            Confirm Selection
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
