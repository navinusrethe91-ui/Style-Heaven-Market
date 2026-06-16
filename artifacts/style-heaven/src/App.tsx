import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import NotFound from "@/pages/not-found";

import Home from "@/pages/home";
import Login from "@/pages/login";
import Register from "@/pages/register";
import AdminEntry from "@/pages/admin/entry";
import AdminDashboard from "@/pages/admin/dashboard";
import SellerDashboard from "@/pages/seller/dashboard";
import Products from "@/pages/products/index";
import ProductDetail from "@/pages/products/detail";
import Cart from "@/pages/cart";
import Checkout from "@/pages/checkout";
import Wishlist from "@/pages/wishlist";
import Orders from "@/pages/orders/index";
import OrderDetail from "@/pages/orders/detail";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ component: Component, roles = [], params }: { component: any, roles?: string[], params?: any }) {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  if (isLoading) return <div className="min-h-[100dvh] flex items-center justify-center">Loading...</div>;

  if (!user) {
    setLocation('/login');
    return null;
  }

  if (roles.length > 0 && !roles.includes(user.role)) {
    setLocation('/');
    return null;
  }

  return <Component params={params} />;
}

function Router() {
  return (
    <div className="flex flex-col min-h-[100dvh]">
      <Navbar />
      <main className="flex-1">
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/login" component={Login} />
          <Route path="/register" component={Register} />
          <Route path="/products" component={Products} />
          <Route path="/products/:id" component={ProductDetail} />

          <Route path="/cart" component={() => <ProtectedRoute component={Cart} />} />
          <Route path="/checkout" component={() => <ProtectedRoute component={Checkout} />} />
          <Route path="/wishlist" component={() => <ProtectedRoute component={Wishlist} />} />
          <Route path="/orders" component={() => <ProtectedRoute component={Orders} />} />
          <Route path="/orders/:id">
            {(params) => <ProtectedRoute component={OrderDetail} params={params} />}
          </Route>

          <Route path="/admin" component={AdminEntry} />
          <Route path="/admin/dashboard" component={() => <ProtectedRoute component={AdminDashboard} roles={['admin']} />} />

          <Route path="/seller/dashboard" component={() => <ProtectedRoute component={SellerDashboard} roles={['seller', 'admin']} />} />

          <Route component={NotFound} />
        </Switch>
      </main>
      <Footer />
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
