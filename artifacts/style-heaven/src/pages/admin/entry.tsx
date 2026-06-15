import { useAdminAccess } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { ShieldAlert } from "lucide-react";

export default function AdminEntry() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();
  const adminAccessMutation = useAdminAccess();

  const handleAdminAccess = () => {
    adminAccessMutation.mutate(undefined, {
      onSuccess: (response) => {
        login(response.token, response.user);
        toast({ title: "Admin access granted" });
        setLocation("/admin/dashboard");
      },
      onError: () => {
        toast({
          title: "Access denied",
          variant: "destructive"
        });
      }
    });
  };

  return (
    <div className="min-h-screen w-full bg-primary flex flex-col items-center justify-center text-primary-foreground p-4">
      <div className="max-w-md w-full text-center space-y-8">
        <ShieldAlert className="w-24 h-24 mx-auto text-primary-foreground opacity-80" />
        <div>
          <h1 className="text-5xl font-black mb-4 tracking-tight">Admin Panel</h1>
          <p className="text-xl opacity-90 font-medium">Style Heaven Control Center</p>
        </div>
        
        <Button 
          size="lg" 
          variant="secondary" 
          className="w-full h-16 text-xl font-bold shadow-xl hover:scale-105 transition-transform"
          onClick={handleAdminAccess}
          disabled={adminAccessMutation.isPending}
        >
          {adminAccessMutation.isPending ? "Entering..." : "Enter Admin Panel"}
        </Button>
      </div>
    </div>
  );
}
