import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import bigBanner1 from "@/assets/banner/bigbanner1.webp";
import miniBanner1 from "@/assets/minibanner/banner1.gif";
import miniBanner2 from "@/assets/minibanner/banner2.gif";
import miniBanner3 from "@/assets/minibanner/banner3.webp";
import miniBanner4 from "@/assets/minibanner/banner4.webp";
import miniBanner5 from "@/assets/minibanner/banner5.webp";
import miniBanner6 from "@/assets/minibanner/banner6.webp";

const categories = [
  ["Laptop", "/products?category=Laptop"],
  ["Sản phẩm Apple", "/products?category=Sản phẩm Apple"],
  ["Điện máy", "/products"],
  ["Điện gia dụng", "/products"],
  ["PC - Máy tính bàn", "/products?category=PC - Máy tính bàn"],
  ["Màn hình máy tính", "/products?category=Màn hình máy tính"],
  ["Linh kiện máy tính", "/products"],
  ["Phụ kiện máy tính", "/products?category=Phụ kiện"],
  ["Gaming Gear", "/products?category=Gaming Gear"],
  ["Điện thoại, Tablet, Phụ kiện", "/products"],
  ["Thiết bị âm thanh", "/products?category=Thiết bị âm thanh"],
  ["Thiết bị văn phòng", "/products?category=Thiết bị văn phòng"],
  ["Giải pháp doanh nghiệp", "/products"],
] as const;

const miniBanners: Array<{
  image: StaticImageData;
  alt: string;
  className?: string;
}> = [
  { image: miniBanner1, alt: "Build PC promotion" },
  { image: miniBanner2, alt: "Gaming laptop promotion" },
  { image: miniBanner3, alt: "iPhone promotion" },
  { image: miniBanner4, alt: "Monitor promotion" },
  { image: miniBanner5, alt: "Education promotion", className: "side" },
  { image: miniBanner6, alt: "Monthly promotion", className: "side" },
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
            {label}
          </Link>
        ))}
      </aside>

      <div className="pv-home-banner-grid">
        <Link href="/products" className="pv-main-banner">
          <BannerImage image={bigBanner1} alt="Main PhongVu promotion" priority />
        </Link>

        <div className="pv-mini-banner-row">
          {miniBanners.slice(0, 4).map((banner) => (
            <Link href="/products" className="pv-mini-banner" key={banner.alt}>
              <BannerImage image={banner.image} alt={banner.alt} />
            </Link>
          ))}
        </div>
      </div>

      <aside className="pv-side-banner-stack" aria-label="Current promotions">
        {miniBanners.slice(4).map((banner) => (
          <Link href="/products" className="pv-side-banner" key={banner.alt}>
            <BannerImage image={banner.image} alt={banner.alt} />
          </Link>
        ))}
      </aside>
    </section>
  );
}
