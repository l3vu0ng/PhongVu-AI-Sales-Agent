"use client";

import Image from "next/image";
import Link from "next/link";
import logoFull from "@/assets/logo/logo-full.svg";
import { useCart } from "@/lib/useCart";

const utilityItems = [
  "Hệ thống Showroom",
  "Dành Cho Doanh Nghiệp",
  "Apple Education",
  "Hotline: 1800 6867",
  "Tin công nghệ",
  "Xây dựng cấu hình",
  "Khuyến mãi",
] as const;

const searchSuggestions = [
  "MacBook Air M5",
  "MacBook Neo",
  "iPhone 17",
  "Laptop",
  "Màn Hình",
  "VGA",
  "Build PC",
  "Back to school",
] as const;

export function StoreHeader() {
  const { count } = useCart();

  return (
    <header className="pv-site-header">
      <div className="pv-header-utility">
        <div className="pv-header-inner">
          {utilityItems.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
      </div>

      <div className="pv-header-main">
        <div className="pv-header-inner pv-header-main-grid">
          <Link href="/" className="pv-wordmark">
            <Image
              src={logoFull}
              alt="PHONGVU.VN"
              width={190}
              height={27}
              priority
            />
          </Link>

          <div className="pv-header-search-stack">
            <form className="pv-header-search" action="/products">
              <input name="query" placeholder="Bạn muốn mua gì hôm nay..." />
            </form>
            <div className="pv-search-suggestions" aria-label="Popular searches">
              {searchSuggestions.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>
          </div>

          <nav className="pv-header-actions" aria-label="Store navigation">
            <Link href="/products">Products</Link>
            <Link href="/cart" className="cart-pill">
              Cart
              <span>{count}</span>
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}
