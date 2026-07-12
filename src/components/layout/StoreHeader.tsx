"use client";

import Image from "next/image";
import Link from "next/link";
import logoFull from "@/assets/logo/logo-full.svg";
import { useCart } from "@/infrastructues/useCart";

export function StoreHeader() {
  const { count } = useCart();

  return (
    <header className="pv-site-header">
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
              <input
                name="query"
                placeholder="What are you looking for today..."
              />
            </form>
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
