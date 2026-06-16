import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, Package, ShoppingBag, Users, Store,
  Tag, Image, TicketPercent, LogOut, ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";

const navItems = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/sellers", label: "Sellers", icon: Store },
  { href: "/admin/categories", label: "Categories", icon: Tag },
  { href: "/admin/banners", label: "Banners", icon: Image },
  { href: "/admin/coupons", label: "Coupons", icon: TicketPercent },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { user, logout } = useAuth();

  return (
    <div className="flex min-h-[calc(100dvh-64px)]">
      <aside className="hidden lg:flex flex-col w-60 shrink-0 bg-black text-white border-r border-white/10">
        <div className="p-4 border-b border-white/10">
          <p className="text-xs text-white/50 uppercase font-semibold tracking-widest mb-1">Admin Panel</p>
          <p className="text-sm font-medium truncate text-primary">{user?.name}</p>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href}>
              <div className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                location === href || location.startsWith(href + "/")
                  ? "bg-primary text-black"
                  : "text-white/70 hover:bg-white/10 hover:text-white"
              )}>
                <Icon className="w-4 h-4 shrink-0" />
                {label}
                {(location === href || location.startsWith(href + "/")) && (
                  <ChevronRight className="w-3 h-3 ml-auto" />
                )}
              </div>
            </Link>
          ))}
        </nav>

        <div className="p-3 border-t border-white/10">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-white/60 hover:text-white hover:bg-white/10"
            onClick={() => { logout(); setLocation("/"); }}
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </aside>

      <div className="flex-1 overflow-auto bg-muted/30">
        {children}
      </div>
    </div>
  );
}
