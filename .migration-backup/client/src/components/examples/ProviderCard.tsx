import { ProviderCard } from '../ProviderCard';

export default function ProviderCardExample() {
  return (
    <div className="p-4 max-w-md">
      <ProviderCard
        name="ABC Plumbing Services"
        serviceTypes={["Plumbing", "Emergency Repairs"]}
        zipCodes={["90210", "90211", "90212"]}
        phone="(555) 123-4567"
        verified={true}
      />
    </div>
  );
}
