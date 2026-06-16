import { useGetAdminDashboard, useGetRevenueAnalytics, useGetTopProducts } from "@workspace/api-client-react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";
import { Package, ShoppingBag, Users, Store, IndianRupee, Clock } from "lucide-react";

export default function AdminDashboard() {
  const { data: dashboard, isLoading } = useGetAdminDashboard();
  const { data: revenueData } = useGetRevenueAnalytics();
  const { data: topProducts } = useGetTopProducts();

  if (isLoading || !dashboard) {
    return (
      <AdminLayout>
        <div className="p-8 text-center text-muted-foreground">Loading dashboard...</div>
      </AdminLayout>
    );
  }

  const statCards = [
    { title: "Total Revenue", value: `₹${dashboard.totalRevenue.toFixed(2)}`, icon: IndianRupee, color: "text-green-600" },
    { title: "Total Sales", value: dashboard.totalSales, icon: ShoppingBag, color: "text-blue-600" },
    { title: "Total Orders", value: dashboard.totalOrders, icon: Package, color: "text-purple-600" },
    { title: "Customers", value: dashboard.totalCustomers, icon: Users, color: "text-orange-600" },
    { title: "Sellers", value: dashboard.totalSellers, icon: Store, color: "text-pink-600" },
    { title: "Pending Orders", value: dashboard.pendingOrders || 0, icon: Clock, color: "text-red-600" },
  ];

  return (
    <AdminLayout>
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Admin Dashboard</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {statCards.map((stat, i) => (
          <Card key={i}>
            <CardContent className="p-6 flex items-center gap-4">
              <div className={`p-4 rounded-full bg-muted ${stat.color}`}>
                <stat.icon className="w-8 h-8" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                <h3 className="text-2xl font-bold">{stat.value}</h3>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Revenue Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              {revenueData && revenueData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" />
                    <YAxis />
                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
                    <RechartsTooltip />
                    <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorRevenue)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground">
                  No revenue data available
                </div>
              )}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Top Products</CardTitle>
          </CardHeader>
          <CardContent>
            {topProducts && topProducts.length > 0 ? (
              <div className="space-y-4">
                {topProducts.slice(0, 5).map((product, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-muted rounded flex items-center justify-center text-xs font-bold text-muted-foreground">
                      #{i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{product.name}</p>
                      <p className="text-xs text-muted-foreground">{product.totalSold} sold</p>
                    </div>
                    <div className="font-semibold text-sm">
                      ₹{product.revenue.toFixed(0)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">No top products</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
    </AdminLayout>
  );
}
