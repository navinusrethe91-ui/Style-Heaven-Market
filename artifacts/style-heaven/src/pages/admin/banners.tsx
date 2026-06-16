import { useState } from "react";
import { useListBanners, useCreateBanner, useUpdateBanner, useDeleteBanner, getListBannersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Image } from "lucide-react";
import type { Banner, BannerInput } from "@workspace/api-client-react";

const EMPTY: BannerInput = { title: "", subtitle: null, imageUrl: "", linkUrl: null, isActive: true, sortOrder: 0 };

function BannerForm({ initial, onSubmit, onClose, isPending }: {
  initial: BannerInput;
  onSubmit: (d: BannerInput) => void;
  onClose: () => void;
  isPending: boolean;
}) {
  const [form, setForm] = useState(initial);
  const set = (k: keyof BannerInput, v: unknown) => setForm(f => ({ ...f, [k]: v }));
  return (
    <form onSubmit={e => { e.preventDefault(); onSubmit(form); }} className="space-y-4">
      <div>
        <Label>Title *</Label>
        <Input value={form.title} onChange={e => set("title", e.target.value)} placeholder="e.g. Summer Sale - 50% Off" required />
      </div>
      <div>
        <Label>Subtitle</Label>
        <Input value={form.subtitle ?? ""} onChange={e => set("subtitle", e.target.value || null)} placeholder="e.g. Shop the best collection" />
      </div>
      <div>
        <Label>Image URL *</Label>
        <Input value={form.imageUrl} onChange={e => set("imageUrl", e.target.value)} placeholder="https://images.unsplash.com/..." required />
        {form.imageUrl && <img src={form.imageUrl} alt="preview" className="mt-2 h-24 w-full object-cover rounded" onError={e => (e.currentTarget.style.display = "none")} />}
      </div>
      <div>
        <Label>Link URL</Label>
        <Input value={form.linkUrl ?? ""} onChange={e => set("linkUrl", e.target.value || null)} placeholder="/products?category=..." />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Sort Order</Label>
          <Input type="number" value={form.sortOrder ?? 0} onChange={e => set("sortOrder", parseInt(e.target.value) || 0)} />
        </div>
        <div className="flex items-center gap-3 pt-6">
          <Switch id="isActiveBanner" checked={form.isActive ?? true} onCheckedChange={v => set("isActive", v)} />
          <Label htmlFor="isActiveBanner" className="cursor-pointer">Active</Label>
        </div>
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={isPending || !form.title || !form.imageUrl}>{isPending ? "Saving..." : "Save Banner"}</Button>
      </DialogFooter>
    </form>
  );
}

export default function AdminBanners() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<Banner | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: banners, isLoading } = useListBanners({ query: { queryKey: getListBannersQueryKey() } });
  const createMutation = useCreateBanner();
  const updateMutation = useUpdateBanner();
  const deleteMutation = useDeleteBanner();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListBannersQueryKey() });

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Banners</h1>
            <p className="text-sm text-muted-foreground">{banners?.length ?? 0} banners</p>
          </div>
          <Button onClick={() => setDialogOpen(true)}><Plus className="w-4 h-4 mr-2" />Add Banner</Button>
        </div>

        {isLoading ? <div className="text-center py-16 text-muted-foreground">Loading...</div> :
          (banners ?? []).length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <Image className="w-16 h-16 mx-auto mb-4 opacity-20" />
              <p>Koi banner nahi hai</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {(banners ?? []).map(banner => (
                <Card key={banner.id} className="overflow-hidden">
                  <CardContent className="p-0">
                    <div className="flex">
                      <img src={banner.imageUrl} alt={banner.title} className="w-32 h-20 object-cover shrink-0" onError={e => (e.currentTarget.style.display = "none")} />
                      <div className="flex-1 p-4 flex items-center justify-between gap-3 min-w-0">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold truncate">{banner.title}</p>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${banner.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                              {banner.isActive ? "Active" : "Inactive"}
                            </span>
                          </div>
                          {banner.subtitle && <p className="text-xs text-muted-foreground truncate">{banner.subtitle}</p>}
                          <p className="text-xs text-muted-foreground">Order: {banner.sortOrder ?? 0}</p>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setEditItem(banner)}>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="destructive" size="icon" className="h-8 w-8" onClick={() => setDeleteId(banner.id)}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )
        }
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Naya Banner Add Karo</DialogTitle></DialogHeader>
          <BannerForm initial={EMPTY} onSubmit={d => createMutation.mutate({ data: d }, { onSuccess: () => { invalidate(); setDialogOpen(false); toast({ title: "Banner add ho gaya!" }); }, onError: () => toast({ title: "Error", variant: "destructive" }) })} onClose={() => setDialogOpen(false)} isPending={createMutation.isPending} />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editItem} onOpenChange={o => !o && setEditItem(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Banner Edit Karo</DialogTitle></DialogHeader>
          {editItem && <BannerForm initial={{ title: editItem.title, subtitle: editItem.subtitle ?? null, imageUrl: editItem.imageUrl, linkUrl: editItem.linkUrl ?? null, isActive: editItem.isActive ?? true, sortOrder: editItem.sortOrder ?? 0 }} onSubmit={d => updateMutation.mutate({ id: editItem.id, data: d }, { onSuccess: () => { invalidate(); setEditItem(null); toast({ title: "Banner update ho gaya!" }); }, onError: () => toast({ title: "Error", variant: "destructive" }) })} onClose={() => setEditItem(null)} isPending={updateMutation.isPending} />}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={o => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Banner delete karna chahte ho?</AlertDialogTitle>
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
