import { useGetSellerDashboard, useListSellerProducts, useListSellerOrders, getGetSellerDashboardQueryKey, getListSellerProductsQueryKey, getListSellerOrdersQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Package, ShoppingBag, IndianRupee, Clock } from "lucide-react";

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  processing: "bg-blue-100 text-blue-800",
  shipped: "bg-purple-100 text-purple-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

export default function SellerDashboard() {
  const { user } = useAuth();

  const { data: dashboard, isLoading } = useGetSellerDashboard({
    query: { enabled: !!user, queryKey: getGetSellerDashboardQueryKey() }
  });

  const { data: products } = useListSellerProducts({
    query: { enabled: !!user, queryKey: getListSellerProductsQueryKey() }
  });

  const { data: orders } = useListSellerOrders({
    query: { enabled: !!user, queryKey: getListSellerOrdersQueryKey() }
  });

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Loading dashboard...</div>;
  }

  const stats = [
    { title: "Total Products", value: dashboard?.totalProducts ?? products?.length ?? 0, icon: Package, color: "text-blue-600" },
    { title: "Total Orders", value: dashboard?.totalOrders ?? 0, icon: ShoppingBag, color: "text-purple-600" },
    { title: "Total Earnings", value: `₹${(dashboard?.totalEarnings ?? 0).toFixed(2)}`, icon: IndianRupee, color: "text-green-600" },
    { title: "Pending Orders", value: dashboard?.pendingOrders ?? 0, icon: Clock, color: "text-orange-600" },
  ];

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Seller Dashboard</h1>
        <p className="text-muted-foreground mt-1">Welcome back, {user?.name}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat, i) => (
          <Card key={i}>
            <CardContent className="p-5 flex items-center gap-3">
              <div className={`p-3 rounded-full bg-muted ${stat.color}`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{stat.title}</p>
                <h3 className="text-xl font-bold">{stat.value}</h3>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle>My Products</CardTitle>
          </CardHeader>
          <CardContent>
            {products && products.length > 0 ? (
              <div className="space-y-3">
                {products.slice(0, 8).map(product => (
                  <div key={product.id} className="flex items-center gap-3 p-2 rounded hover:bg-muted/50">
                    <img
                      src={product.images?.[0] || "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=80"}
                      alt={product.name}
                      className="w-12 h-12 object-cover rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{product.name}</p>
                      <p className="text-xs text-muted-foreground">Stock: {product.stock}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold">₹{product.price}</p>
                      {product.discount && product.discount > 0 ? (
                        <p className="text-xs text-green-600">{product.discount}% off</p>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 text-muted-foreground">
                <Package className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>No products yet</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Orders</CardTitle>
          </CardHeader>
          <CardContent>
            {orders && orders.length > 0 ? (
              <div className="space-y-3">
                {orders.slice(0, 8).map(order => (
                  <div key={order.id} className="flex items-center justify-between p-2 rounded hover:bg-muted/50">
                    <div>
                      <p className="text-sm font-medium">Order #{order.id}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(order.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold">₹{order.total}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[order.status] || 'bg-gray-100 text-gray-800'}`}>
                        {order.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 text-muted-foreground">
                <ShoppingBag className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>No orders yet</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
