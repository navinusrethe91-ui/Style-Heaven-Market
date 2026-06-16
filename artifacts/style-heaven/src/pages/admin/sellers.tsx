import { useState } from "react";
import { useAdminListSellers, useAdminUpdateSellerStatus, getAdminListSellersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Store, Search, CheckCircle, XCircle } from "lucide-react";

const statusColors: Record<string, string> = {
  approved: "bg-green-100 text-green-800",
  pending: "bg-yellow-100 text-yellow-800",
  suspended: "bg-red-100 text-red-800",
};

export default function AdminSellers() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");

  const { data: sellers, isLoading } = useAdminListSellers({
    query: { queryKey: getAdminListSellersQueryKey() }
  });
  const updateStatus = useAdminUpdateSellerStatus();

  const handleStatus = (id: number, status: string) => {
    updateStatus.mutate({ id, data: { status } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getAdminListSellersQueryKey() });
        toast({ title: `Seller ${status} ho gaya!` });
      },
      onError: () => toast({ title: "Error aa gaya", variant: "destructive" }),
    });
  };

  const filtered = (sellers ?? []).filter(s =>
    (s.shopName ?? "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">Sellers</h1>
          <p className="text-sm text-muted-foreground">{sellers?.length ?? 0} registered sellers</p>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by shop name..."
            className="pl-10"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {isLoading ? (
          <div className="text-center py-16 text-muted-foreground">Loading sellers...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Store className="w-16 h-16 mx-auto mb-4 opacity-20" />
            <p>Koi seller nahi mila</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {filtered.map(seller => (
              <Card key={seller.id}>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center shrink-0">
                    <Store className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{seller.shopName}</p>
                    <p className="text-xs text-muted-foreground truncate">{seller.description}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${statusColors[seller.status] || "bg-gray-100 text-gray-800"}`}>
                        {seller.status}
                      </span>
                      {seller.totalProducts != null && (
                        <span className="text-xs text-muted-foreground">{seller.totalProducts} products</span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    {seller.status !== "approved" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-green-600 border-green-200 hover:bg-green-50 h-8 text-xs gap-1"
                        onClick={() => handleStatus(seller.id, "approved")}
                        disabled={updateStatus.isPending}
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        Approve
                      </Button>
                    )}
                    {seller.status !== "suspended" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-600 border-red-200 hover:bg-red-50 h-8 text-xs gap-1"
                        onClick={() => handleStatus(seller.id, "suspended")}
                        disabled={updateStatus.isPending}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Suspend
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
