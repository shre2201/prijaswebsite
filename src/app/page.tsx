import { db } from "@/lib/db";
import { getGoogleReviews } from "@/lib/google-reviews";

export const dynamic = "force-dynamic";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { HeroSection } from "@/components/sections/hero";
import { AboutSection } from "@/components/sections/about";
import { HowItWorksSection } from "@/components/sections/how-it-works";
import { ProductsSection } from "@/components/sections/products";
import { ServicesSection } from "@/components/sections/services";
import { TestimonialsSection } from "@/components/sections/testimonials";
import { ConsultationBookingSection } from "@/components/sections/consultation-booking";
import { BlogPreviewSection } from "@/components/sections/blog-preview";

export default async function HomePage() {
  const [rawProducts, posts, google, rawServices] = await Promise.all([
    db.product.findMany({
      where: { isActive: true },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      select: { id: true, name: true, description: true, images: true },
    }),
    db.blogPost.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      take: 3,
      select: { id: true, title: true, slug: true, excerpt: true, tags: true, publishedAt: true },
    }),
    getGoogleReviews(),
    db.service.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, description: true },
    }),
  ]);

  const products = rawProducts;
  const services = rawServices;

  return (
    <>
      <Navbar />
      <main>
        <HeroSection />
        <AboutSection />
        <HowItWorksSection />
        <ProductsSection products={products} />
        <ServicesSection services={services} />
        <TestimonialsSection
          google={{
            rating: google.rating,
            userRatingCount: google.userRatingCount,
            mapsUrl: google.mapsUrl,
            writeReviewUrl: google.writeReviewUrl,
            reviews: google.reviews,
          }}
        />
        <ConsultationBookingSection />
        <BlogPreviewSection posts={posts} />
      </main>
      <Footer />
    </>
  );
}
