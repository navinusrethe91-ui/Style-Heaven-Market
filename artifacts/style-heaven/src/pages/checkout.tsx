import { useAuth } from "@/lib/auth";
import { useGetCart, useCreateOrder, useClearCart, getGetCartQueryKey } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Textarea } from "@/components/ui/textarea";

const checkoutSchema = z.object({
  shippingAddress: z.string().min(10, "Please enter a complete address"),
  paymentMethod: z.enum(["cod", "upi", "card"]),
});

export default function Checkout() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: cart, isLoading } = useGetCart({
    query: { enabled: !!user, queryKey: getGetCartQueryKey() }
  });

  const createOrderMutation = useCreateOrder();
  const clearCartMutation = useClearCart();

  const form = useForm<z.infer<typeof checkoutSchema>>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      shippingAddress: "",
      paymentMethod: "cod",
    },
  });

  if (isLoading) return <div className="p-8 text-center">Loading checkout...</div>;

  if (!cart || cart.items.length === 0) {
    setLocation("/cart");
    return null;
  }

  const onSubmit = (data: z.infer<typeof checkoutSchema>) => {
    createOrderMutation.mutate(
      { 
        data: { 
          shippingAddress: data.shippingAddress, 
          paymentMethod: data.paymentMethod,
          couponCode: cart.couponCode
        } 
      },
      {
        onSuccess: (order) => {
          clearCartMutation.mutate(undefined, {
            onSuccess: () => {
              queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
              toast({ title: "Order placed successfully!" });
              setLocation(`/orders/${order.id}`);
            }
          });
        },
        onError: () => {
          toast({ title: "Failed to place order", variant: "destructive" });
        }
      }
    );
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Checkout</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-xl font-bold mb-4">Shipping Address</h2>
                  <FormField
                    control={form.control}
                    name="shippingAddress"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Address</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Enter your complete delivery address" 
                            className="resize-none h-24"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <h2 className="text-xl font-bold mb-4">Payment Method</h2>
                  <FormField
                    control={form.control}
                    name="paymentMethod"
                    render={({ field }) => (
                      <FormItem className="space-y-3">
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="flex flex-col space-y-1"
                          >
                            <FormItem className="flex items-center space-x-3 space-y-0 p-3 border rounded-md cursor-pointer">
                              <FormControl>
                                <RadioGroupItem value="cod" />
                              </FormControl>
                              <FormLabel className="font-medium cursor-pointer w-full">Cash on Delivery (COD)</FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-3 space-y-0 p-3 border rounded-md cursor-pointer opacity-50">
                              <FormControl>
                                <RadioGroupItem value="upi" disabled />
                              </FormControl>
                              <FormLabel className="font-medium cursor-pointer w-full">UPI (Coming Soon)</FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-3 space-y-0 p-3 border rounded-md cursor-pointer opacity-50">
                              <FormControl>
                                <RadioGroupItem value="card" disabled />
                              </FormControl>
                              <FormLabel className="font-medium cursor-pointer w-full">Credit/Debit Card (Coming Soon)</FormLabel>
                            </FormItem>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <Button type="submit" size="lg" className="w-full text-lg h-14" disabled={createOrderMutation.isPending}>
                {createOrderMutation.isPending ? "Placing Order..." : `Place Order • ₹${cart.total.toFixed(2)}`}
              </Button>
            </form>
          </Form>
        </div>

        <div>
          <Card className="sticky top-24 bg-muted/30">
            <CardContent className="p-6">
              <h2 className="text-xl font-bold mb-4">Order Summary</h2>
              
              <div className="space-y-4 mb-6 max-h-[40vh] overflow-auto pr-2">
                {cart.items.map((item) => (
                  <div key={item.productId} className="flex gap-4">
                    <img 
                      src={item.product.images?.[0] || "https://images.unsplash.com/photo-1523381210434-271e8be1f52b"} 
                      alt={item.product.name}
                      className="w-16 h-16 object-cover rounded"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-medium line-clamp-2">{item.product.name}</p>
                      <div className="flex justify-between text-sm mt-1 text-muted-foreground">
                        <span>Qty: {item.quantity}</span>
                        <span className="font-medium text-foreground">₹{(item.product.price * item.quantity).toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3 border-t pt-4">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span>₹{cart.subtotal.toFixed(2)}</span>
                </div>
                {cart.discount && cart.discount > 0 ? (
                  <div className="flex justify-between text-green-600">
                    <span>Discount</span>
                    <span>-₹{cart.discount.toFixed(2)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between text-muted-foreground">
                  <span>Shipping</span>
                  <span className="text-green-600 font-medium">Free</span>
                </div>
                <div className="border-t pt-3 flex justify-between font-bold text-lg">
                  <span>Total Payable</span>
                  <span>₹{cart.total.toFixed(2)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
