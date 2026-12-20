
import { Hero } from '@/components/home/Hero'
import { Marquee } from '@/components/home/Marquee'
import { CategorySection } from '@/components/home/CategorySection'
import { PosterCarousel } from '@/components/home/PosterCarousel'
import { CollectionsSection } from '@/components/home/CollectionsSection'
import { FeedbackSection } from '@/components/home/FeedbackSection'
import { ProductRail } from '@/components/product/ProductRail'
import { Action } from '@/components/ui/Action'
import { useNewArrivals, useBestSellers } from '@/features/catalogue/useCatalogue'
import { ArchiveManifesto } from '@/components/home/ArchiveManifesto'

export default function Home() {
  const newArrivals = useNewArrivals(8)
  const bestSellers = useBestSellers(8)

  return (
    <>
      <Hero />

      <CategorySection />

      <PosterCarousel />

      <div id="new-arrivals" className="scroll-mt-24">
        <Marquee />
        <ProductRail
          pieces={newArrivals.data ?? []}
          label="New Arrivals"
          isLoading={newArrivals.isLoading}
          action={
            (newArrivals.data?.length ?? 0) > 0 ? (
              <Action to="/shop" variant="ghost" size="sm" withArrow>
                View All
              </Action>
            ) : null
          }
          className="py-10 sm:py-14"
        />
      </div>

      <div id="best-sellers" className="scroll-mt-24">
        <ProductRail
          pieces={bestSellers.data ?? []}
          label="Best Sellers"
          isLoading={bestSellers.isLoading}
          action={
            (bestSellers.data?.length ?? 0) > 0 ? (
              <Action to="/shop" variant="ghost" size="sm" withArrow>
                View All
              </Action>
            ) : null
          }
          className="py-10 sm:py-14"
        />
      </div>
       <ArchiveManifesto/>
      <CollectionsSection />
      <FeedbackSection />
    </>
  )
}
