import { useState } from "react";
import { useListCategories, useCreateCategory, useUpdateCategory, useDeleteCategory, getListCategoriesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Tag } from "lucide-react";
import type { Category, CategoryInput } from "@workspace/api-client-react";

const EMPTY: CategoryInput = { name: "", imageUrl: null };

function CategoryForm({ initial, onSubmit, onClose, isPending }: {
  initial: CategoryInput;
  onSubmit: (d: CategoryInput) => void;
  onClose: () => void;
  isPending: boolean;
}) {
  const [form, setForm] = useState(initial);
  return (
    <form onSubmit={e => { e.preventDefault(); onSubmit(form); }} className="space-y-4">
      <div>
        <Label>Category Name *</Label>
        <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Women's Fashion" required />
      </div>
      <div>
        <Label>Image URL</Label>
        <Input value={form.imageUrl ?? ""} onChange={e => setForm(f => ({ ...f, imageUrl: e.target.value || null }))} placeholder="https://images.unsplash.com/..." />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={isPending || !form.name}>{isPending ? "Saving..." : "Save"}</Button>
      </DialogFooter>
    </form>
  );
}

export default function AdminCategories() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<Category | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: categories, isLoading } = useListCategories({ query: { queryKey: getListCategoriesQueryKey() } });
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const deleteMutation = useDeleteCategory();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Categories</h1>
            <p className="text-sm text-muted-foreground">{categories?.length ?? 0} categories</p>
          </div>
          <Button onClick={() => setDialogOpen(true)}><Plus className="w-4 h-4 mr-2" />Add Category</Button>
        </div>

        {isLoading ? <div className="text-center py-16 text-muted-foreground">Loading...</div> :
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {(categories ?? []).map(cat => (
              <Card key={cat.id}>
                <CardContent className="p-4 flex items-center gap-3">
                  {cat.imageUrl ? (
                    <img src={cat.imageUrl} alt={cat.name} className="w-12 h-12 rounded-full object-cover shrink-0" />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                      <Tag className="w-5 h-5 text-primary" />
                    </div>
                  )}
                  <p className="font-medium flex-1 truncate">{cat.name}</p>
                  <div className="flex gap-1 shrink-0">
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setEditItem(cat)}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button variant="destructive" size="icon" className="h-8 w-8" onClick={() => setDeleteId(cat.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        }
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Naya Category Add Karo</DialogTitle></DialogHeader>
          <CategoryForm initial={EMPTY} onSubmit={d => createMutation.mutate({ data: d }, { onSuccess: () => { invalidate(); setDialogOpen(false); toast({ title: "Category add ho gayi!" }); }, onError: () => toast({ title: "Error", variant: "destructive" }) })} onClose={() => setDialogOpen(false)} isPending={createMutation.isPending} />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editItem} onOpenChange={o => !o && setEditItem(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Category Edit Karo</DialogTitle></DialogHeader>
          {editItem && <CategoryForm initial={{ name: editItem.name, imageUrl: editItem.imageUrl ?? null }} onSubmit={d => updateMutation.mutate({ id: editItem.id, data: d }, { onSuccess: () => { invalidate(); setEditItem(null); toast({ title: "Category update ho gayi!" }); }, onError: () => toast({ title: "Error", variant: "destructive" }) })} onClose={() => setEditItem(null)} isPending={updateMutation.isPending} />}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={o => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Category delete karna chahte ho?</AlertDialogTitle>
            <AlertDialogDescription>Yeh action undo nahi hoga.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={() => deleteMutation.mutate({ id: deleteId! }, { onSuccess: () => { invalidate(); setDeleteId(null); toast({ title: "Delete ho gayi!" }); }, onError: () => toast({ title: "Error", variant: "destructive" }) })}>
              {deleteMutation.isPending ? "Deleting..." : "Delete Karo"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
