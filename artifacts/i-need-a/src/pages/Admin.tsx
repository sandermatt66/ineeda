import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useClerk } from "@clerk/react";
import { Building2, Mail, Phone, MapPin, Calendar, Filter } from "lucide-react";

interface Provider {
  id: number;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  addressStreet: string;
  addressCity: string;
  addressZip: string;
  primaryServiceZip: string | null;
  status: string;
  subscriptionStatus: string | null;
  createdAt: string;
  serviceCount?: number;
  zipCodeCount?: number;
}

export default function Admin() {
  const { signOut } = useClerk();
  const signOutButton = (
    <Button
      variant="outline"
      onClick={() => signOut({ redirectUrl: import.meta.env.BASE_URL })}
      data-testid="button-sign-out"
    >
      Sign out
    </Button>
  );
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");

  const { data: providers, isLoading, error } = useQuery<Provider[]>({
    queryKey: ['/api/admin/providers'],
    // Don't keep contact details in memory after leaving the page.
    gcTime: 0,
  });

  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">Loading provider data...</div>
      </div>
    );
  }

  if (error) {
    const denied = error.message.startsWith("403");
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle>{denied ? "Access denied" : "Error Loading Providers"}</CardTitle>
            <CardDescription>
              {denied ? "This account is not an admin." : error.message}
            </CardDescription>
          </CardHeader>
          <CardContent>{signOutButton}</CardContent>
        </Card>
      </div>
    );
  }

  const filteredProviders = providers?.filter((provider) => {
    const matchesStatus = statusFilter === "all" || provider.status === statusFilter;
    const matchesSearch = 
      provider.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      provider.contactName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      provider.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (provider.primaryServiceZip?.includes(searchTerm.trim()) ?? false);
    return matchesStatus && matchesSearch;
  });

  const stats = {
    total: providers?.length || 0,
    active: providers?.filter(p => p.status === 'active').length || 0,
    pending: providers?.filter(p => p.status === 'pending_payment').length || 0,
    inactive: providers?.filter(p => p.status === 'inactive').length || 0,
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive" | "outline", label: string }> = {
      active: { variant: "default", label: "Active" },
      pending_payment: { variant: "secondary", label: "Pending Payment" },
      inactive: { variant: "destructive", label: "Inactive" },
    };
    const config = variants[status] || { variant: "outline" as const, label: status };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <div className="container mx-auto py-8 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Provider Admin Dashboard</h1>
          <p className="text-muted-foreground">
            View and manage all registered service providers
          </p>
        </div>
        {signOutButton}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Providers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.active}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Pending Payment</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Inactive</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.inactive}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <div>
              <CardTitle>All Providers</CardTitle>
              <CardDescription>
                {filteredProviders?.length || 0} provider(s) found
              </CardDescription>
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              <div className="flex-1 md:w-64">
                <Input
                  placeholder="Search by name, email or ZIP..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  data-testid="input-search-providers"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]" data-testid="select-status-filter">
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="pending_payment">Pending Payment</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Company</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Primary Service ZIP</TableHead>
                  <TableHead>Coverage</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Registered</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProviders && filteredProviders.length > 0 ? (
                  filteredProviders.map((provider) => (
                    <TableRow key={provider.id} data-testid={`row-provider-${provider.id}`}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-muted-foreground" />
                          {provider.companyName}
                        </div>
                      </TableCell>
                      <TableCell>{provider.contactName}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Mail className="h-4 w-4 text-muted-foreground" />
                          <a 
                            href={`mailto:${provider.email}`} 
                            className="text-primary hover:underline"
                            data-testid={`link-email-${provider.id}`}
                          >
                            {provider.email}
                          </a>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Phone className="h-4 w-4 text-muted-foreground" />
                          {provider.phone}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-muted-foreground" />
                          <div className="text-sm">
                            <div>{provider.addressCity}</div>
                            <div className="text-muted-foreground">{provider.addressZip}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell data-testid={`text-service-zip-${provider.id}`}>
                        {provider.primaryServiceZip}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{provider.serviceCount || 0} services</div>
                          <div className="text-muted-foreground">{provider.zipCodeCount || 0} zip codes</div>
                        </div>
                      </TableCell>
                      <TableCell>{getStatusBadge(provider.status)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Calendar className="h-4 w-4" />
                          {new Date(provider.createdAt).toLocaleDateString()}
                        </div>
                      </TableCell>
                      <TableCell>
                        {provider.status === 'pending_payment' && (
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => window.open(`/activate?email=${provider.email}`, '_blank')}
                            data-testid={`button-activate-${provider.id}`}
                          >
                            Send Activation
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center text-muted-foreground py-8">
                      No providers found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
