import { useState } from "react";
import { useListProducts, useCreateProduct, useUpdateProduct, useDeleteProduct, useListCategories, getListProductsQueryKey, getListCategoriesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Search, Package } from "lucide-react";
import type { Product, ProductInput } from "@workspace/api-client-react";

const EMPTY_FORM: ProductInput = {
  name: "",
  description: "",
  price: 0,
  originalPrice: null,
  discount: null,
  stock: 0,
  images: [],
  categoryId: 0,
  isFeatured: false,
};

function ProductForm({
  initial,
  onSubmit,
  onClose,
  isPending,
}: {
  initial: ProductInput;
  onSubmit: (data: ProductInput) => void;
  onClose: () => void;
  isPending: boolean;
}) {
  const [form, setForm] = useState<ProductInput>(initial);
  const [imageInput, setImageInput] = useState((initial.images ?? []).join("\n"));

  const { data: categories } = useListCategories({
    query: { queryKey: getListCategoriesQueryKey() }
  });

  const set = (key: keyof ProductInput, value: unknown) =>
    setForm(f => ({ ...f, [key]: value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const images = imageInput.split("\n").map(s => s.trim()).filter(Boolean);
    onSubmit({ ...form, images });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4">
        <div>
          <Label htmlFor="name">Product Name *</Label>
          <Input
            id="name"
            value={form.name}
            onChange={e => set("name", e.target.value)}
            placeholder="e.g. Floral Summer Dress"
            required
          />
        </div>

        <div>
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={form.description ?? ""}
            onChange={e => set("description", e.target.value)}
            placeholder="Product description..."
            className="resize-none h-20"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="price">Selling Price (₹) *</Label>
            <Input
              id="price"
              type="number"
              min={0}
              step="0.01"
              value={form.price}
              onChange={e => set("price", parseFloat(e.target.value) || 0)}
              required
            />
          </div>
          <div>
            <Label htmlFor="originalPrice">Original MRP (₹)</Label>
            <Input
              id="originalPrice"
              type="number"
              min={0}
              step="0.01"
              value={form.originalPrice ?? ""}
              onChange={e => set("originalPrice", e.target.value ? parseFloat(e.target.value) : null)}
              placeholder="Optional"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="discount">Discount (%)</Label>
            <Input
              id="discount"
              type="number"
              min={0}
              max={100}
              step="0.01"
              value={form.discount ?? ""}
              onChange={e => set("discount", e.target.value ? parseFloat(e.target.value) : null)}
              placeholder="e.g. 30"
            />
          </div>
          <div>
            <Label htmlFor="stock">Stock Quantity *</Label>
            <Input
              id="stock"
              type="number"
              min={0}
              value={form.stock}
              onChange={e => set("stock", parseInt(e.target.value) || 0)}
              required
            />
          </div>
        </div>

        <div>
          <Label>Category *</Label>
          <Select
            value={form.categoryId ? String(form.categoryId) : ""}
            onValueChange={v => set("categoryId", parseInt(v))}
            required
          >
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {categories?.map(cat => (
                <SelectItem key={cat.id} value={String(cat.id)}>{cat.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="images">Image URLs (ek URL per line)</Label>
          <Textarea
            id="images"
            value={imageInput}
            onChange={e => setImageInput(e.target.value)}
            placeholder={"https://images.unsplash.com/...\nhttps://..."}
            className="resize-none h-20 font-mono text-xs"
          />
          <p className="text-xs text-muted-foreground mt-1">Unsplash, Cloudinary, ya koi bhi direct image URL</p>
        </div>

        <div className="flex items-center gap-3 p-3 border rounded-lg">
          <Switch
            id="isFeatured"
            checked={form.isFeatured ?? false}
            onCheckedChange={v => set("isFeatured", v)}
          />
          <div>
            <Label htmlFor="isFeatured" className="cursor-pointer">Featured Product</Label>
            <p className="text-xs text-muted-foreground">Homepage pe dikhega</p>
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={isPending || !form.name || !form.categoryId || form.price <= 0}>
          {isPending ? "Saving..." : "Save Product"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export default function AdminProducts() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: products, isLoading } = useListProducts(undefined, {
    query: { queryKey: getListProductsQueryKey() }
  });

  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  const deleteMutation = useDeleteProduct();

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });

  const handleCreate = (data: ProductInput) => {
    createMutation.mutate({ data }, {
      onSuccess: () => {
        invalidate();
        setDialogOpen(false);
        toast({ title: "Product add ho gaya!" });
      },
      onError: () => toast({ title: "Error aa gaya", variant: "destructive" }),
    });
  };

  const handleUpdate = (data: ProductInput) => {
    if (!editProduct) return;
    updateMutation.mutate({ id: editProduct.id, data }, {
      onSuccess: () => {
        invalidate();
        setEditProduct(null);
        toast({ title: "Product update ho gaya!" });
      },
      onError: () => toast({ title: "Error aa gaya", variant: "destructive" }),
    });
  };

  const handleDelete = () => {
    if (!deleteId) return;
    deleteMutation.mutate({ id: deleteId }, {
      onSuccess: () => {
        invalidate();
        setDeleteId(null);
        toast({ title: "Product delete ho gaya!" });
      },
      onError: () => toast({ title: "Error aa gaya", variant: "destructive" }),
    });
  };

  const productList = products?.products ?? [];
  const filtered = productList.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.categoryName ?? "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Products</h1>
            <p className="text-sm text-muted-foreground">{products?.total ?? 0} total products</p>
          </div>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Product
          </Button>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search products..."
            className="pl-10"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {isLoading ? (
          <div className="text-center py-16 text-muted-foreground">Loading products...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Package className="w-16 h-16 mx-auto mb-4 opacity-20" />
            <p>Koi product nahi mila</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {filtered.map(product => (
              <Card key={product.id} className="overflow-hidden">
                <CardContent className="p-0">
                  <div className="flex items-center gap-4 p-4">
                    <img
                      src={product.images?.[0] || "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=80"}
                      alt={product.name}
                      className="w-16 h-16 object-cover rounded-lg shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start gap-2 flex-wrap">
                        <p className="font-semibold truncate flex-1">{product.name}</p>
                        {product.isFeatured && (
                          <span className="text-[10px] bg-primary text-black font-bold px-2 py-0.5 rounded-full shrink-0">
                            FEATURED
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{product.categoryName}</p>
                      <div className="flex items-center gap-3 mt-1 flex-wrap">
                        <span className="font-bold text-sm">₹{product.price}</span>
                        {product.originalPrice && (
                          <span className="text-xs text-muted-foreground line-through">₹{product.originalPrice}</span>
                        )}
                        {product.discount && (
                          <span className="text-xs text-green-600 font-medium">{product.discount}% off</span>
                        )}
                        <span className="text-xs text-muted-foreground ml-auto">Stock: {product.stock}</span>
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setEditProduct(product)}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setDeleteId(product.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Naya Product Add Karo</DialogTitle>
          </DialogHeader>
          <ProductForm
            initial={EMPTY_FORM}
            onSubmit={handleCreate}
            onClose={() => setDialogOpen(false)}
            isPending={createMutation.isPending}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editProduct} onOpenChange={open => !open && setEditProduct(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Product Edit Karo</DialogTitle>
          </DialogHeader>
          {editProduct && (
            <ProductForm
              initial={{
                name: editProduct.name,
                description: editProduct.description ?? "",
                price: editProduct.price,
                originalPrice: editProduct.originalPrice ?? null,
                discount: editProduct.discount ?? null,
                stock: editProduct.stock,
                images: editProduct.images ?? [],
                categoryId: editProduct.categoryId,
                isFeatured: editProduct.isFeatured ?? false,
              }}
              onSubmit={handleUpdate}
              onClose={() => setEditProduct(null)}
              isPending={updateMutation.isPending}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={open => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Product delete karna chahte ho?</AlertDialogTitle>
            <AlertDialogDescription>
              Yeh action undo nahi hoga. Product permanently delete ho jaayega.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? "Deleting..." : "Haan, Delete Karo"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
