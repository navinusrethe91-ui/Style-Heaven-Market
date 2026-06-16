import { useState } from "react";
import { useListCoupons, useCreateCoupon, useUpdateCoupon, useDeleteCoupon, getListCouponsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, TicketPercent } from "lucide-react";
import type { Coupon, CouponInput } from "@workspace/api-client-react";

const EMPTY: CouponInput = { code: "", discountType: "percentage", discountValue: 10, minOrderAmount: null, maxUses: null, isActive: true, expiresAt: null };

function CouponForm({ initial, onSubmit, onClose, isPending }: {
  initial: CouponInput;
  onSubmit: (d: CouponInput) => void;
  onClose: () => void;
  isPending: boolean;
}) {
  const [form, setForm] = useState(initial);
  const set = (k: keyof CouponInput, v: unknown) => setForm(f => ({ ...f, [k]: v }));
  return (
    <form onSubmit={e => { e.preventDefault(); onSubmit(form); }} className="space-y-4">
      <div>
        <Label>Coupon Code *</Label>
        <Input value={form.code} onChange={e => set("code", e.target.value.toUpperCase())} placeholder="e.g. SAVE50" required className="font-mono uppercase" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Discount Type *</Label>
          <Select value={form.discountType} onValueChange={v => set("discountType", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="percentage">Percentage (%)</SelectItem>
              <SelectItem value="fixed">Fixed Amount (₹)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Discount Value *</Label>
          <Input type="number" min={0} value={form.discountValue} onChange={e => set("discountValue", parseFloat(e.target.value) || 0)} required />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Min Order Amount (₹)</Label>
          <Input type="number" min={0} value={form.minOrderAmount ?? ""} onChange={e => set("minOrderAmount", e.target.value ? parseFloat(e.target.value) : null)} placeholder="Optional" />
        </div>
        <div>
          <Label>Max Uses</Label>
          <Input type="number" min={0} value={form.maxUses ?? ""} onChange={e => set("maxUses", e.target.value ? parseInt(e.target.value) : null)} placeholder="Unlimited" />
        </div>
      </div>
      <div>
        <Label>Expires At</Label>
        <Input type="datetime-local" value={form.expiresAt ? form.expiresAt.slice(0, 16) : ""} onChange={e => set("expiresAt", e.target.value ? new Date(e.target.value).toISOString() : null)} />
      </div>
      <div className="flex items-center gap-3 p-3 border rounded-lg">
        <Switch id="isActive" checked={form.isActive ?? true} onCheckedChange={v => set("isActive", v)} />
        <Label htmlFor="isActive" className="cursor-pointer">Active Coupon</Label>
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={isPending || !form.code}>{isPending ? "Saving..." : "Save Coupon"}</Button>
      </DialogFooter>
    </form>
  );
}

export default function AdminCoupons() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<Coupon | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: coupons, isLoading } = useListCoupons({ query: { queryKey: getListCouponsQueryKey() } });
  const createMutation = useCreateCoupon();
  const updateMutation = useUpdateCoupon();
  const deleteMutation = useDeleteCoupon();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListCouponsQueryKey() });

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Coupons</h1>
            <p className="text-sm text-muted-foreground">{coupons?.length ?? 0} coupons</p>
          </div>
          <Button onClick={() => setDialogOpen(true)}><Plus className="w-4 h-4 mr-2" />Add Coupon</Button>
        </div>

        {isLoading ? <div className="text-center py-16 text-muted-foreground">Loading...</div> :
          (coupons ?? []).length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <TicketPercent className="w-16 h-16 mx-auto mb-4 opacity-20" />
              <p>Koi coupon nahi hai</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {(coupons ?? []).map(coupon => (
                <Card key={coupon.id}>
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-primary text-lg">{coupon.code}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${coupon.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                          {coupon.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5">
                        {coupon.discountType === "percentage" ? `${coupon.discountValue}% off` : `₹${coupon.discountValue} off`}
                        {coupon.minOrderAmount ? ` · Min order ₹${coupon.minOrderAmount}` : ""}
                        {coupon.maxUses ? ` · Max ${coupon.maxUses} uses` : ""}
                      </p>
                      {coupon.expiresAt && (
                        <p className="text-xs text-muted-foreground">Expires: {new Date(coupon.expiresAt).toLocaleDateString('en-IN')}</p>
                      )}
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setEditItem(coupon)}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="destructive" size="icon" className="h-8 w-8" onClick={() => setDeleteId(coupon.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )
        }
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Naya Coupon Add Karo</DialogTitle></DialogHeader>
          <CouponForm initial={EMPTY} onSubmit={d => createMutation.mutate({ data: d }, { onSuccess: () => { invalidate(); setDialogOpen(false); toast({ title: "Coupon add ho gaya!" }); }, onError: () => toast({ title: "Error", variant: "destructive" }) })} onClose={() => setDialogOpen(false)} isPending={createMutation.isPending} />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editItem} onOpenChange={o => !o && setEditItem(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Coupon Edit Karo</DialogTitle></DialogHeader>
          {editItem && <CouponForm initial={{ code: editItem.code, discountType: editItem.discountType, discountValue: editItem.discountValue, minOrderAmount: editItem.minOrderAmount ?? null, maxUses: editItem.maxUses ?? null, isActive: editItem.isActive ?? true, expiresAt: editItem.expiresAt ?? null }} onSubmit={d => updateMutation.mutate({ id: editItem.id, data: d }, { onSuccess: () => { invalidate(); setEditItem(null); toast({ title: "Coupon update ho gaya!" }); }, onError: () => toast({ title: "Error", variant: "destructive" }) })} onClose={() => setEditItem(null)} isPending={updateMutation.isPending} />}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={o => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Coupon delete karna chahte ho?</AlertDialogTitle>
            <AlertDialogDescription>Yeh action undo nahi hoga.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={() => deleteMutation.mutate({ id: deleteId! }, { onSuccess: () => { invalidate(); setDeleteId(null); toast({ title: "Delete ho gaya!" }); }, onError: () => toast({ title: "Error", variant: "destructive" }) })}>
              {deleteMutation.isPending ? "Deleting..." : "Delete Karo"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
