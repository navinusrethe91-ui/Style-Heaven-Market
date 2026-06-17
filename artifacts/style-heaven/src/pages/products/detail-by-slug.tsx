import { useGetProductBySlug, useGetRelatedProducts, useListProductReviews, useAddToCart, useAddToWishlist, getGetCartQueryKey, getGetProductBySlugQueryKey, getGetRelatedProductsQueryKey, getListProductReviewsQueryKey } from "@workspace/api-client-react";
import { useParams, Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star, ShoppingCart, Heart, ShieldCheck, Truck, RefreshCw, ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { ProductCard } from "@/components/ProductCard";
import { ShareButton } from "@/components/ShareButton";
import { useQueryClient } from "@tanstack/react-query";

export default function ProductDetailBySlug() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const { data: product, isLoading } = useGetProductBySlug(slug!, {
    query: { enabled: !!slug, queryKey: getGetProductBySlugQueryKey(slug!) }
  });

  const { data: relatedProducts } = useGetRelatedProducts(product?.id ?? 0, {
    query: { enabled: !!product?.id, queryKey: getGetRelatedProductsQueryKey(product?.id ?? 0) }
  });

  const { data: reviews } = useListProductReviews(product?.id ?? 0, {
    query: { enabled: !!product?.id, queryKey: getListProductReviewsQueryKey(product?.id ?? 0) }
  });

  const addToCartMutation = useAddToCart();
  const addToWishlistMutation = useAddToWishlist();

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <div className="animate-pulse space-y-4 max-w-4xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="aspect-[4/5] bg-muted rounded-xl" />
            <div className="space-y-4">
              <div className="h-8 bg-muted rounded w-3/4" />
              <div className="h-6 bg-muted rounded w-1/4" />
              <div className="h-12 bg-muted rounded w-1/3" />
              <div className="h-14 bg-muted rounded" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="text-2xl font-bold mb-4">Product nahi mila 😕</p>
        <p className="text-muted-foreground mb-6">Ye product exist nahi karta ya delete ho gaya hai.</p>
        <Button onClick={() => setLocation("/products")}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Saare Products Dekho
        </Button>
      </div>
    );
  }

  const images =
    product.images && product.images.length > 0
      ? product.images
      : ["https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&q=80&w=600"];
  const mainImage = selectedImage || images[0];

  const handleAddToCart = () => {
    if (!user) { setLocation("/login"); return; }
    addToCartMutation.mutate(
      { data: { productId: product.id, quantity: 1 } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
          toast({ title: "Cart mein add ho gaya! 🛒", description: product.name });
        },
      }
    );
  };

  const handleAddToWishlist = () => {
    if (!user) { setLocation("/login"); return; }
    addToWishlistMutation.mutate(
      { data: { productId: product.id } },
      { onSuccess: () => toast({ title: "Wishlist mein add ho gaya! ❤️" }) }
    );
  };

  const productPath = product.slug ? `/product/${product.slug}` : `/products/${product.id}`;

  return (
    <div className="container mx-auto px-4 py-6 md:py-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1 text-sm text-muted-foreground mb-6 flex-wrap">
        <Link href="/" className="hover:text-primary transition-colors">Home</Link>
        <span>/</span>
        <Link href={`/products?categoryId=${product.categoryId}`} className="hover:text-primary transition-colors">
          {product.categoryName || "Products"}
        </Link>
        <span>/</span>
        <span className="text-foreground font-medium truncate max-w-[200px]">{product.name}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 mb-16">
        {/* Image Gallery */}
        <div className="flex flex-col gap-3">
          <div className="relative aspect-[4/5] bg-muted rounded-xl overflow-hidden">
            <img
              src={mainImage}
              alt={product.name}
              className="w-full h-full object-cover"
              onError={e => { (e.currentTarget as HTMLImageElement).src = "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=600"; }}
            />
            {product.discount && product.discount > 0 && (
              <Badge className="absolute top-4 left-4 bg-destructive text-destructive-foreground text-base font-bold px-3 py-1">
                {product.discount}% OFF
              </Badge>
            )}
            {product.stock === 0 && (
              <div className="absolute inset-0 bg-background/60 backdrop-blur-sm flex items-center justify-center">
                <Badge variant="secondary" className="text-lg font-semibold px-4 py-2">OUT OF STOCK</Badge>
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {images.map((img, i) => (
                <button
                  key={i}
                  className={`shrink-0 w-16 h-20 rounded-lg overflow-hidden border-2 transition-colors ${selectedImage === img || (!selectedImage && i === 0) ? "border-primary" : "border-transparent hover:border-muted-foreground/30"}`}
                  onClick={() => setSelectedImage(img)}
                >
                  <img src={img} alt={`${product.name} ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="flex flex-col">
          {/* Title + Share */}
          <div className="flex items-start justify-between gap-3 mb-3">
            <h1 className="text-2xl md:text-3xl font-bold leading-tight flex-1">{product.name}</h1>
            <ShareButton
              productName={product.name}
              productUrl={productPath}
              productImage={images[0]}
              price={product.price}
            />
          </div>

          {/* Rating + seller */}
          <div className="flex items-center gap-3 mb-4 flex-wrap text-sm">
            {product.rating && (
              <div className="flex items-center gap-1 bg-green-100 text-green-800 px-2 py-1 rounded font-medium">
                <Star className="w-3.5 h-3.5 fill-current" />
                {product.rating.toFixed(1)}
              </div>
            )}
            <span className="text-muted-foreground">{product.reviewCount || 0} Reviews</span>
            <span className="text-muted-foreground">•</span>
            <span className="text-muted-foreground">
              By <span className="font-medium text-foreground">{product.sellerName || "Style Heaven"}</span>
            </span>
          </div>

          {/* Price */}
          <div className="flex items-end gap-3 mb-6">
            <span className="text-4xl font-black">₹{product.price.toFixed(0)}</span>
            {product.originalPrice && product.originalPrice > product.price && (
              <>
                <span className="text-xl text-muted-foreground line-through mb-1">
                  ₹{product.originalPrice.toFixed(0)}
                </span>
                <span className="text-green-600 font-semibold text-sm mb-1">
                  ₹{(product.originalPrice - product.price).toFixed(0)} bachoge!
                </span>
              </>
            )}
          </div>

          {/* CTA Buttons */}
          <div className="flex gap-3 mb-8">
            <Button
              size="lg"
              className="flex-1 text-base h-12"
              onClick={handleAddToCart}
              disabled={addToCartMutation.isPending || product.stock === 0}
            >
              <ShoppingCart className="mr-2 h-5 w-5" />
              {product.stock === 0 ? "Out of Stock" : addToCartMutation.isPending ? "Adding..." : "Add to Cart"}
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="w-12 h-12 p-0 shrink-0"
              onClick={handleAddToWishlist}
              disabled={addToWishlistMutation.isPending}
              title="Wishlist mein add karo"
            >
              <Heart className="h-5 w-5" />
            </Button>
          </div>

          {/* Trust badges */}
          <div className="grid grid-cols-3 gap-3 border-y py-5 mb-6">
            {[
              { icon: ShieldCheck, label: "100% Genuine" },
              { icon: RefreshCw, label: "7 Days Return" },
              { icon: Truck, label: "Free Delivery" },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex flex-col items-center text-center gap-1.5 text-xs text-muted-foreground">
                <Icon className="w-5 h-5 text-primary" />
                <span>{label}</span>
              </div>
            ))}
          </div>

          {/* Description */}
          {product.description && (
            <div>
              <h3 className="font-bold mb-2">Product Details</h3>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>
          )}

          {/* SEO Slug display */}
          <div className="mt-4 p-3 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground font-mono break-all">
              🔗 {window.location.origin}{productPath}
            </p>
          </div>
        </div>
      </div>

      {/* Reviews */}
      {reviews && reviews.length > 0 && (
        <div className="mb-12">
          <h2 className="text-xl font-bold mb-4">Customer Reviews</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews.map(review => (
              <div key={review.id} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold">{review.userName || "Anonymous"}</span>
                  <div className="flex items-center text-primary gap-1">
                    <Star className="w-4 h-4 fill-current" />
                    <span className="text-sm font-medium">{review.rating}</span>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">{review.comment}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Related products */}
      {relatedProducts && relatedProducts.length > 0 && (
        <div>
          <h2 className="text-xl font-bold mb-4">Similar Products</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 md:gap-5">
            {relatedProducts.map(prod => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
