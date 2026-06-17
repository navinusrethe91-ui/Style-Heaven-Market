import { useGetProduct, useListProductReviews, useGetRelatedProducts, useAddToCart, useAddToWishlist, getGetCartQueryKey, getGetProductQueryKey, getGetRelatedProductsQueryKey, getListProductReviewsQueryKey } from "@workspace/api-client-react";
import { useParams, Link, useLocation } from "wouter";
import { ShareButton } from "@/components/ShareButton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star, ShoppingCart, Heart, ShieldCheck, Truck, RefreshCw } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { ProductCard } from "@/components/ProductCard";
import { useQueryClient } from "@tanstack/react-query";

export default function ProductDetail() {
  const { id } = useParams();
  const productId = Number(id);
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const { data: product, isLoading } = useGetProduct(productId, {
    query: { enabled: !!productId, queryKey: getGetProductQueryKey(productId) }
  });

  const { data: relatedProducts } = useGetRelatedProducts(productId, {
    query: { enabled: !!productId, queryKey: getGetRelatedProductsQueryKey(productId) }
  });

  const { data: reviews } = useListProductReviews(productId, {
    query: { enabled: !!productId, queryKey: getListProductReviewsQueryKey(productId) }
  });

  const addToCartMutation = useAddToCart();
  const addToWishlistMutation = useAddToWishlist();

  if (isLoading || !product) {
    return <div className="container mx-auto px-4 py-8 text-center">Loading product...</div>;
  }

  const images = product.images && product.images.length > 0 
    ? product.images 
    : ["https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&q=80&w=600"];

  const mainImage = selectedImage || images[0];

  const handleAddToCart = () => {
    if (!user) {
      setLocation("/login");
      return;
    }
    
    addToCartMutation.mutate(
      { data: { productId, quantity: 1 } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
          toast({ title: "Added to cart", description: `${product.name} has been added to your cart.` });
        }
      }
    );
  };

  const handleAddToWishlist = () => {
    if (!user) {
      setLocation("/login");
      return;
    }

    addToWishlistMutation.mutate(
      { data: { productId } },
      {
        onSuccess: () => {
          toast({ title: "Added to wishlist" });
        }
      }
    );
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <div className="flex items-center text-sm text-muted-foreground mb-6">
        <Link href="/" className="hover:text-primary">Home</Link>
        <span className="mx-2">/</span>
        <Link href={`/products?categoryId=${product.categoryId}`} className="hover:text-primary">{product.categoryName || "Category"}</Link>
        <span className="mx-2">/</span>
        <span className="text-foreground truncate">{product.name}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-16">
        {/* Image Gallery */}
        <div className="flex flex-col gap-4">
          <div className="aspect-[4/5] bg-muted rounded-lg overflow-hidden relative">
            <img src={mainImage} alt={product.name} className="w-full h-full object-cover" />
            {product.discount && product.discount > 0 && (
              <Badge className="absolute top-4 left-4 bg-destructive text-destructive-foreground hover:bg-destructive text-lg font-bold px-3 py-1">
                {product.discount}% OFF
              </Badge>
            )}
          </div>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {images.map((img, i) => (
              <button 
                key={i} 
                className={`w-20 h-24 flex-shrink-0 rounded-md overflow-hidden border-2 ${selectedImage === img || (!selectedImage && i === 0) ? 'border-primary' : 'border-transparent'}`}
                onClick={() => setSelectedImage(img)}
              >
                <img src={img} alt={`${product.name} ${i+1}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Product Info */}
        <div className="flex flex-col">
          <div className="flex items-start justify-between gap-3 mb-2">
            <h1 className="text-3xl font-bold flex-1">{product.name}</h1>
            <ShareButton
              productName={product.name}
              productUrl={product.slug ? `/product/${product.slug}` : `/products/${product.id}`}
              productImage={product.images?.[0]}
              price={product.price}
            />
          </div>
          
          <div className="flex items-center gap-4 mb-4 text-sm">
            {product.rating && (
              <div className="flex items-center gap-1 bg-green-100 text-green-800 px-2 py-1 rounded font-medium">
                <Star className="w-4 h-4 fill-current" />
                {product.rating.toFixed(1)}
              </div>
            )}
            <span className="text-muted-foreground">{product.reviewCount || 0} Reviews</span>
            <span className="text-muted-foreground">|</span>
            <span className="text-muted-foreground">Sold by <span className="font-medium text-foreground">{product.sellerName || "Style Heaven"}</span></span>
          </div>

          <div className="flex items-end gap-3 mb-6">
            <span className="text-4xl font-black">₹{product.price.toFixed(2)}</span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-xl text-muted-foreground line-through mb-1">
                ₹{product.originalPrice.toFixed(2)}
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-4 mb-8">
            <Button 
              size="lg" 
              className="flex-1 text-lg h-14" 
              onClick={handleAddToCart}
              disabled={addToCartMutation.isPending || product.stock === 0}
            >
              <ShoppingCart className="mr-2 h-5 w-5" />
              {product.stock === 0 ? "Out of Stock" : "Add to Cart"}
            </Button>
            <Button 
              size="lg" 
              variant="outline" 
              className="flex-1 sm:flex-none w-full sm:w-14 h-14 p-0"
              onClick={handleAddToWishlist}
              disabled={addToWishlistMutation.isPending}
            >
              <Heart className="h-5 w-5" />
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-4 border-y py-6 mb-8">
            <div className="flex flex-col items-center text-center gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="w-6 h-6 text-primary" />
              <span>100% Genuine</span>
            </div>
            <div className="flex flex-col items-center text-center gap-2 text-sm text-muted-foreground">
              <RefreshCw className="w-6 h-6 text-primary" />
              <span>7 Days Return</span>
            </div>
            <div className="flex flex-col items-center text-center gap-2 text-sm text-muted-foreground">
              <Truck className="w-6 h-6 text-primary" />
              <span>Free Delivery</span>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-bold mb-3">Product Details</h3>
            <div className="prose prose-sm prose-gray dark:prose-invert">
              {product.description || "No description available for this product."}
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <div className="mb-16">
        <h2 className="text-2xl font-bold mb-6">Customer Reviews</h2>
        {reviews && reviews.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {reviews.map((review) => (
              <div key={review.id} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold">{review.userName || "Anonymous"}</span>
                  <div className="flex items-center text-primary">
                    <Star className="w-4 h-4 fill-current" />
                    <span className="ml-1 text-sm font-medium">{review.rating}</span>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">{review.comment}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">No reviews yet. Be the first to review this product!</p>
        )}
      </div>

      {/* Related Products */}
      {relatedProducts && relatedProducts.length > 0 && (
        <div>
          <h2 className="text-2xl font-bold mb-6">Similar Products</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
            {relatedProducts.map(prod => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
