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
import { ZipCodeMapSelector } from "./ZipCodeMapSelector";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface ZipSelectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  centerZip: string;
  serviceIds: number[];
  selectedZipCodes: string[];
  onZipCodesChange: (zipCodes: string[]) => void;
}

export function ZipSelectionDialog({
  open,
  onOpenChange,
  centerZip,
  serviceIds,
  selectedZipCodes,
  onZipCodesChange,
}: ZipSelectionDialogProps) {
  const [tempSelectedZips, setTempSelectedZips] = useState<string[]>(selectedZipCodes);

  // Sync tempSelectedZips with selectedZipCodes when dialog opens or prop changes
  useEffect(() => {
    if (open) {
      setTempSelectedZips(selectedZipCodes);
    }
  }, [open, selectedZipCodes]);

  // Use first service ID for capacity checking on map
  const serviceIdForMap = serviceIds[0] || 0;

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

  const isValid = tempSelectedZips.length >= 3 && tempSelectedZips.length <= 12;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Select Your Service Coverage Area</DialogTitle>
          <DialogDescription>
            Choose 3-12 zip codes where you want to offer your services. These zip codes will apply to all selected services.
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

          {centerZip && serviceIdForMap > 0 && (
            <ZipCodeMapSelector
              centerZip={centerZip}
              serviceId={serviceIdForMap}
              selectedZipCodes={tempSelectedZips}
              onZipCodesChange={setTempSelectedZips}
            />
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
            disabled={!isValid}
            data-testid="button-confirm-zips"
          >
            Confirm Selection
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
