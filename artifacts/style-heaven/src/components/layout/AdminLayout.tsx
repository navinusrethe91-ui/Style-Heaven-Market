import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, Package, ShoppingBag, Users, Store,
  Tag, Image, TicketPercent, LogOut, Menu, X, ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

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

function NavLinks({ location, onNavigate }: { location: string; onNavigate?: () => void }) {
  const { logout } = useAuth();
  const [, setLocation] = useLocation();
  return (
    <div className="flex flex-col h-full">
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = location === href || location.startsWith(href + "/");
          return (
            <Link key={href} href={href} onClick={onNavigate}>
              <div className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                active ? "bg-primary text-black" : "text-white/70 hover:bg-white/10 hover:text-white"
              )}>
                <Icon className="w-4 h-4 shrink-0" />
                {label}
                {active && <ChevronRight className="w-3 h-3 ml-auto" />}
              </div>
            </Link>
          );
        })}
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
    </div>
  );
}

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentLabel = navItems.find(n => location === n.href || location.startsWith(n.href + "/"))?.label ?? "Admin";

  return (
    <div className="flex min-h-[calc(100dvh-64px)]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 bg-black text-white border-r border-white/10">
        <div className="p-4 border-b border-white/10">
          <p className="text-xs text-white/50 uppercase font-semibold tracking-widest mb-1">Admin Panel</p>
          <p className="text-sm font-medium truncate text-primary">{user?.name}</p>
        </div>
        <NavLinks location={location} />
      </aside>

      {/* Mobile top bar */}
      <div className="flex flex-col flex-1 min-w-0">
        <div className="lg:hidden flex items-center gap-3 bg-black text-white px-4 py-3 border-b border-white/10">
          <Button
            variant="ghost"
            size="icon"
            className="text-white hover:bg-white/10 h-9 w-9"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </Button>
          <div>
            <p className="text-xs text-white/50 leading-none mb-0.5">Admin Panel</p>
            <p className="text-sm font-semibold text-primary">{currentLabel}</p>
          </div>
        </div>

        {/* Mobile drawer */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" className="p-0 bg-black text-white border-r border-white/10 w-64">
            <SheetHeader className="p-4 border-b border-white/10 text-left">
              <SheetTitle className="text-white text-sm">Admin Panel</SheetTitle>
              <p className="text-xs text-primary truncate">{user?.name}</p>
            </SheetHeader>
            <NavLinks location={location} onNavigate={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>

        <div className="flex-1 overflow-auto bg-muted/30">
          {children}
        </div>
      </div>
    </div>
  );
}
