import { useListBanners, useListCategories, useGetFeaturedProducts, useListProducts } from "@workspace/api-client-react";
import { ProductCard } from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { SiWhatsapp } from "react-icons/si";

export default function Home() {
  const { data: banners } = useListBanners();
  const { data: categories } = useListCategories();
  const { data: featuredProducts } = useGetFeaturedProducts();
  const { data: trendingProducts } = useListProducts({ limit: 8 });

  return (
    <div className="w-full">
      {/* Hero Banner Section */}
      <section className="bg-primary text-primary-foreground py-12 md:py-24">
        <div className="container mx-auto px-4 flex flex-col items-center text-center gap-6">
          <h1 className="text-4xl md:text-6xl font-bold max-w-3xl tracking-tight">
            Discover Your Next Favorite Style
          </h1>
          <p className="text-lg md:text-xl opacity-90 max-w-2xl">
            Style Heaven brings you the latest trends at unbeatable prices. Shop fresh collections daily.
          </p>
          <div className="flex gap-4 mt-4">
            <Link href="/products">
              <Button size="lg" variant="secondary" className="font-semibold px-8 h-12 text-base">
                Shop Now
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories && categories.length > 0 && (
        <section className="py-12 container mx-auto px-4">
          <h2 className="text-2xl font-bold mb-6">Shop by Category</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {categories.map(category => (
              <Link key={category.id} href={`/products?categoryId=${category.id}`}>
                <div className="flex flex-col items-center gap-2 cursor-pointer group">
                  <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center overflow-hidden group-hover:ring-4 ring-primary transition-all">
                    {category.imageUrl ? (
                      <img src={category.imageUrl} alt={category.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="text-xl font-bold text-muted-foreground">{category.name[0]}</div>
                    )}
                  </div>
                  <span className="font-medium text-sm group-hover:text-primary transition-colors text-center">{category.name}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products */}
      {featuredProducts && featuredProducts.length > 0 && (
        <section className="py-12 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Featured Products</h2>
              <Link href="/products">
                <Button variant="ghost" className="text-primary hover:text-primary/80">View All</Button>
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
              {featuredProducts.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* WhatsApp Button */}
      <a 
        href="https://wa.me/919999999999" 
        target="_blank" 
        rel="noreferrer"
        className="fixed bottom-6 right-6 z-50 bg-[#25D366] text-white p-4 rounded-full shadow-lg hover:bg-[#20bd5a] hover:scale-110 transition-all"
        aria-label="Contact us on WhatsApp"
      >
        <SiWhatsapp className="w-8 h-8" />
      </a>
    </div>
  );
}
