import { Product } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star } from "lucide-react";
import { motion } from "framer-motion";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const defaultImage = "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&q=80&w=400";
  const image = product.images && product.images.length > 0 ? product.images[0] : defaultImage;

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
    >
      <Link href={product.slug ? `/product/${product.slug}` : `/products/${product.id}`}>
        <Card className="h-full overflow-hidden flex flex-col cursor-pointer border-0 shadow-sm hover:shadow-md transition-shadow group bg-card">
          <div className="relative aspect-[4/5] overflow-hidden bg-muted">
            <img 
              src={image} 
              alt={product.name} 
              className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-105"
            />
            {product.discount && product.discount > 0 && (
              <Badge className="absolute top-2 left-2 bg-destructive text-destructive-foreground hover:bg-destructive font-bold z-10">
                {product.discount}% OFF
              </Badge>
            )}
            {product.stock === 0 && (
              <div className="absolute inset-0 bg-background/60 flex items-center justify-center backdrop-blur-sm z-10">
                <Badge variant="secondary" className="text-sm font-semibold">OUT OF STOCK</Badge>
              </div>
            )}
          </div>
          <CardContent className="p-4 flex-grow flex flex-col gap-1">
            <h3 className="font-semibold text-sm line-clamp-2 leading-tight group-hover:text-primary transition-colors">
              {product.name}
            </h3>
            {product.rating && (
              <div className="flex items-center gap-1 mt-auto pt-2">
                <Star className="w-3.5 h-3.5 fill-primary text-primary" />
                <span className="text-xs font-medium">{product.rating.toFixed(1)}</span>
                <span className="text-xs text-muted-foreground">({product.reviewCount})</span>
              </div>
            )}
          </CardContent>
          <CardFooter className="p-4 pt-0 flex items-end gap-2">
            <span className="text-lg font-bold">₹{product.price.toFixed(2)}</span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-sm text-muted-foreground line-through mb-0.5">
                ₹{product.originalPrice.toFixed(2)}
              </span>
            )}
          </CardFooter>
        </Card>
      </Link>
    </motion.div>
  );
}
