import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import bigBanner1 from "@/assets/banner/bigbanner1.webp";
import bigBanner2 from "@/assets/banner/bigbanner2.webp";
import bigBanner3 from "@/assets/banner/bigbanner3.webp";
import bigBanner4 from "@/assets/banner/bigbanner4.webp";
import bigBanner5 from "@/assets/banner/bigbanner5.webp";
import bigBanner6 from "@/assets/banner/bigbanner6.webp";
import miniBanner1 from "@/assets/minibanner/banner1.gif";
import miniBanner2 from "@/assets/minibanner/banner2.gif";
import miniBanner3 from "@/assets/minibanner/banner3.webp";
import miniBanner4 from "@/assets/minibanner/banner4.webp";
import miniBanner5 from "@/assets/minibanner/banner5.webp";
import miniBanner6 from "@/assets/minibanner/banner6.webp";
import { mapCategoryLabel } from "@/infrastructues/textUtils";

const categories = [
  ["Laptop", "/products?category=Laptop"],
  ["Sản phẩm Apple", "/products?category=Sản phẩm Apple"],
  ["PC - Máy tính bàn", "/products?category=PC - Máy tính bàn"],
  ["Màn hình máy tính", "/products?category=Màn hình máy tính"],
  ["Phụ kiện", "/products?category=Phụ kiện"],
  ["Gaming Gear", "/products?category=Gaming Gear"],
  ["Thiết bị âm thanh", "/products?category=Thiết bị âm thanh"],
  ["Thiết bị văn phòng", "/products?category=Thiết bị văn phòng"],
] as const;

const mainBanners: Array<{
  image: StaticImageData;
  alt: string;
}> = [
  { image: bigBanner1, alt: "PhongVu main promotion 1" },
  { image: bigBanner2, alt: "PhongVu main promotion 2" },
  { image: bigBanner3, alt: "PhongVu main promotion 3" },
  { image: bigBanner4, alt: "PhongVu main promotion 4" },
  { image: bigBanner5, alt: "PhongVu main promotion 5" },
  { image: bigBanner6, alt: "PhongVu main promotion 6" },
];

const sideBanners: Array<{ image: StaticImageData; alt: string }> = [
  { image: miniBanner1, alt: "Education promotion" },
  { image: miniBanner2, alt: "Monthly gift promotion" },
];

const bottomBanners: Array<{ image: StaticImageData; alt: string }> = [
  { image: miniBanner3, alt: "Build PC promotion" },
  { image: miniBanner4, alt: "Gaming laptop promotion" },
  { image: miniBanner5, alt: "iPhone promotion" },
  { image: miniBanner6, alt: "Monitor promotion" },
];

function BannerImage({
  image,
  alt,
  priority = false,
}: {
  image: StaticImageData;
  alt: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={image}
      alt={alt}
      fill
      sizes="(max-width: 900px) 100vw, 760px"
      priority={priority}
      unoptimized={image.src.endsWith(".gif")}
    />
  );
}

export function HomeHero() {
  return (
    <section className="pv-home-hero pv-container">
      <aside className="pv-home-menu" aria-label="Product categories">
        {categories.map(([label, href]) => (
          <Link href={href} key={label}>
            <span aria-hidden="true" />
            {mapCategoryLabel(label)}
          </Link>
        ))}
      </aside>

      <div className="pv-home-banner-grid">
        <div className="pv-main-banner" aria-label="Featured promotions">
          <div className="pv-main-banner-track">
            {[...mainBanners, mainBanners[0]].map((banner, index) => (
              <Link
                href="/products"
                className="pv-main-banner-slide"
                key={`${banner.alt}-${index}`}
                style={{ animationDelay: `${index * 3}s` }}
              >
                <BannerImage
                  image={banner.image}
                  alt={banner.alt}
                  priority={index === 0}
                />
              </Link>
            ))}
          </div>
        </div>

        <div className="pv-mini-banner-row">
          {bottomBanners.map((banner) => (
            <Link href="/products" className="pv-mini-banner" key={banner.alt}>
              <BannerImage image={banner.image} alt={banner.alt} />
            </Link>
          ))}
        </div>
      </div>

      <aside className="pv-side-banner-stack" aria-label="Current promotions">
        {sideBanners.map((banner) => (
          <Link href="/products" className="pv-side-banner" key={banner.alt}>
            <BannerImage image={banner.image} alt={banner.alt} />
          </Link>
        ))}
      </aside>
    </section>
  );
}
