import { useGetOrder, getGetOrderQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, ArrowLeft, MapPin, Truck } from "lucide-react";

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  processing: "bg-blue-100 text-blue-800",
  shipped: "bg-purple-100 text-purple-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

const statusSteps = ["pending", "processing", "shipped", "delivered"];

export default function OrderDetail({ params }: { params: { id: string } }) {
  const orderId = Number(params.id);
  const { data: order, isLoading } = useGetOrder(orderId, {
    query: { enabled: !!orderId, queryKey: getGetOrderQueryKey(orderId) }
  });

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Loading order details...</div>;
  }

  if (!order) {
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <Package className="w-24 h-24 text-muted mx-auto mb-4" />
        <h1 className="text-2xl font-bold mb-4">Order not found</h1>
        <Link href="/orders">
          <Button>Back to Orders</Button>
        </Link>
      </div>
    );
  }

  const currentStep = statusSteps.indexOf(order.status);

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <Link href="/orders">
        <Button variant="ghost" size="sm" className="mb-6 -ml-2">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Orders
        </Button>
      </Link>

      <div className="flex items-start justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">Order #{order.id}</h1>
          <p className="text-muted-foreground text-sm">
            Placed on {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <span className={`text-sm px-3 py-1 rounded-full font-semibold capitalize ${statusColors[order.status] || 'bg-gray-100 text-gray-800'}`}>
          {order.status}
        </span>
      </div>

      {order.status !== 'cancelled' && (
        <Card className="mb-6">
          <CardContent className="p-6">
            <h2 className="font-semibold mb-4">Order Progress</h2>
            <div className="flex items-center gap-0">
              {statusSteps.map((step, i) => (
                <div key={step} className="flex items-center flex-1 last:flex-none">
                  <div className="flex flex-col items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 ${i <= currentStep ? 'bg-primary border-primary text-primary-foreground' : 'border-muted-foreground/30 text-muted-foreground'}`}>
                      {i < currentStep ? '✓' : i + 1}
                    </div>
                    <p className={`text-xs mt-1 capitalize text-center w-16 ${i <= currentStep ? 'text-primary font-medium' : 'text-muted-foreground'}`}>
                      {step}
                    </p>
                  </div>
                  {i < statusSteps.length - 1 && (
                    <div className={`flex-1 h-0.5 mb-4 ${i < currentStep ? 'bg-primary' : 'bg-muted-foreground/20'}`} />
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Items Ordered</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {order.items?.map((item, i) => (
                <div key={i} className="flex gap-4">
                  <img
                    src={item.productImage || "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=80"}
                    alt={item.productName}
                    className="w-20 h-20 object-cover rounded"
                  />
                  <div className="flex-1">
                    <p className="font-medium">{item.productName}</p>
                    <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                    <p className="text-sm font-semibold mt-1">₹{item.price} each</p>
                  </div>
                  <div className="font-bold text-right">
                    ₹{(item.price * item.quantity).toFixed(2)}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {order.shippingAddress && (
            <Card>
              <CardContent className="p-5 flex gap-3">
                <MapPin className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold mb-1">Delivery Address</p>
                  <p className="text-sm text-muted-foreground">{order.shippingAddress}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {order.trackingNumber && (
            <Card>
              <CardContent className="p-5 flex gap-3">
                <Truck className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold mb-1">Tracking Number</p>
                  <p className="text-sm font-mono">{order.trackingNumber}</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div>
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle className="text-base">Price Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>₹{(order.total + (order.discount ?? 0)).toFixed(2)}</span>
              </div>
              {order.discount && order.discount > 0 ? (
                <div className="flex justify-between text-green-600">
                  <span>Discount</span>
                  <span>-₹{order.discount.toFixed(2)}</span>
                </div>
              ) : null}
              <div className="flex justify-between text-muted-foreground">
                <span>Shipping</span>
                <span className="text-green-600 font-medium">Free</span>
              </div>
              <div className="border-t pt-3 flex justify-between font-bold text-base">
                <span>Total</span>
                <span>₹{order.total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground text-xs">
                <span>Payment</span>
                <span className="capitalize">{order.paymentStatus || 'COD'}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
