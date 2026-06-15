import { useListProducts, useListCategories } from "@workspace/api-client-react";
import { ProductCard } from "@/components/ProductCard";
import { useLocation } from "wouter";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";

export default function Products() {
  const searchParams = new URLSearchParams(window.location.search);
  const categoryId = searchParams.get('categoryId');
  const search = searchParams.get('q') || '';

  const [sort, setSort] = useState<string>("newest");
  
  const { data: productsData, isLoading } = useListProducts({
    search: search || undefined,
    categoryId: categoryId ? Number(categoryId) : undefined,
    sort: sort,
    limit: 20
  });

  const { data: categories } = useListCategories();

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold">All Products</h1>
          {search && <p className="text-muted-foreground mt-1">Search results for "{search}"</p>}
        </div>
        
        <div className="flex gap-4 w-full md:w-auto">
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest First</SelectItem>
              <SelectItem value="price_asc">Price: Low to High</SelectItem>
              <SelectItem value="price_desc">Price: High to Low</SelectItem>
              <SelectItem value="rating">Top Rated</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="hidden md:block space-y-6">
          <div>
            <h3 className="font-semibold mb-3">Categories</h3>
            <div className="space-y-2">
              <Link href="/products" className={`block hover:text-primary ${!categoryId ? 'font-medium text-primary' : 'text-muted-foreground'}`}>
                All Categories
              </Link>
              {categories?.map(cat => (
                <Link 
                  key={cat.id} 
                  href={`/products?categoryId=${cat.id}`}
                  className={`block hover:text-primary ${categoryId === String(cat.id) ? 'font-medium text-primary' : 'text-muted-foreground'}`}
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="md:col-span-3">
          {isLoading ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="bg-muted aspect-[4/5] rounded-md mb-2"></div>
                  <div className="h-4 bg-muted rounded w-3/4 mb-1"></div>
                  <div className="h-4 bg-muted rounded w-1/4"></div>
                </div>
              ))}
            </div>
          ) : productsData?.products && productsData.products.length > 0 ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
              {productsData.products.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="text-center py-24 text-muted-foreground">
              No products found matching your criteria.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Temporary Link wrapper since wouter's Link doesn't work well inside regular anchors
function Link({ href, children, className }: { href: string, children: React.ReactNode, className?: string }) {
  const [, setLocation] = useLocation();
  return (
    <a 
      href={href} 
      className={className} 
      onClick={(e) => {
        e.preventDefault();
        setLocation(href);
      }}
    >
      {children}
    </a>
  );
}
