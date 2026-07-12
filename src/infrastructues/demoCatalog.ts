import type { Product } from "@/core/types";

export const marketCatalogCheckedAt = new Date("2026-07-05T00:00:00.000+07:00");

type MarketProductRow = {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  priceOriginal: number;
  priceSale?: number;
  imageUrl: string;
  sourceUrl: string;
  description: string;
};

const marketRows: MarketProductRow[] = [
  {
    id: "20000000-0000-4000-8000-000000000001",
    sku: "PV-260105700",
    name: "Laptop Asus Vivobook 15 M1502NAQ-BQ021W (Ryzen 5 150/ 16GB/ 512GB/ Windows 11 Home)",
    brand: "Asus",
    category: "Laptop",
    priceOriginal: 20590000,
    priceSale: 17790000,
    imageUrl:
      "https://lh3.googleusercontent.com/QY4sJIqEHe7YL3zkgpxyV3rNmdHuJbdCnp6B9p6g8s0TgA3LEDb9qxP_Ngpvh9naQajrMZ3709mk9xZQvXIu5OyTN82fz8kd",
    sourceUrl:
      "https://phongvu.vn/laptop-asus-vivobook-15-m1502naq-bq021w--s260105700",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Laptop.",
  },
  {
    id: "20000000-0000-4000-8000-000000000002",
    sku: "PV-250716146",
    name: "Laptop Asus Vivobook 14 X1404VA-EB509W (i3-1315U/ 8GB/ 512GB/ Win 11 Home)",
    brand: "Asus",
    category: "Laptop",
    priceOriginal: 16990000,
    priceSale: 14990000,
    imageUrl:
      "https://lh3.googleusercontent.com/POMFpct57q8eK0YRG71LhliLe0ERrKKRAQP60cWPVW-9MyaJ4k6OPY0TV-Ui3_yyEOdg9M-i2lo5gXRCHWMLeBS9OFzcTIU",
    sourceUrl:
      "https://phongvu.vn/laptop-asus-vivobook-14-x1404va-eb509w--s250716146",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Laptop.",
  },
  {
    id: "20000000-0000-4000-8000-000000000003",
    sku: "PV-260105680",
    name: "Laptop Asus Vivobook 15 X1504VA-BQ265W (Core 5 120U/ 16GB/ 512GB/ Win 11 Home)",
    brand: "Asus",
    category: "Laptop",
    priceOriginal: 22990000,
    priceSale: 18490000,
    imageUrl:
      "https://lh3.googleusercontent.com/QOZAYV9A-BeMYbLnBzVg6cDODOIDNrNRYqa-DeQxRx8UrA18Z26d3GPNifVsLFIfVbfyH4Do9_zUc-xX3FsSHEGNGqQeDIY",
    sourceUrl:
      "https://phongvu.vn/laptop-asus-vivobook-15-x1504va-bq265w--s260105680",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Laptop.",
  },
  {
    id: "20000000-0000-4000-8000-000000000004",
    sku: "PV-250203197",
    name: "Laptop Asus Vivobook 16 A1607QA-MB067WS (Snapdragon X X1 26 100/ 16GB/ 512GB/ Win 11 Home + Office + Microsoft)",
    brand: "Asus",
    category: "Laptop",
    priceOriginal: 20990000,
    priceSale: 19690000,
    imageUrl:
      "https://lh3.googleusercontent.com/BcUBqDPJDu3IqhiPZWFk_a3QZvK4NNgY_sKW7aaVI8AR0IeIqVqEZxQpUKJ1UR2X9IQTNITNzpwrZi53ydrFc4T5uGNmTCOq",
    sourceUrl:
      "https://phongvu.vn/laptop-asus-vivobook-16-a1607qa-mb067w--s250203197",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Laptop.",
  },
  {
    id: "20000000-0000-4000-8000-000000000005",
    sku: "PV-260102100",
    name: "Laptop Asus Vivobook 14 M1407GA-LY270W (Ryzen AI 7 445/ AMD Radeon/ 16GB/ 512GB/ Windows 11 Home)",
    brand: "Asus",
    category: "Laptop",
    priceOriginal: 26990000,
    priceSale: 23490000,
    imageUrl:
      "https://lh3.googleusercontent.com/j4uG3BXYlzj1RdweTxG9pp-3zbMTzlHvrxYnJTbMWoLLbJomABsKXZVhkGqF9F7-YRhV47eqbMs352ueYBmoxRp1rei1e8k",
    sourceUrl:
      "https://phongvu.vn/laptop-asus-vivobook-14-m1407ga-ly270w--s260102100",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Laptop.",
  },
  {
    id: "20000000-0000-4000-8000-000000000006",
    sku: "PV-250413908",
    name: "Củ sạc Apple 20W USB-C (MD3J4ZA/A)",
    brand: "Apple",
    category: "Sản phẩm Apple",
    priceOriginal: 890000,
    priceSale: 390000,
    imageUrl:
      "https://lh3.googleusercontent.com/AMQ5u54eE9w2-rrnvytqEPABFH57lPtJBuPEXlamdTf1im8-1Q8jBqsj6o6jw9pKdnRmxpF-m-jttR0-U9iVHcnaK7DxahYPOw",
    sourceUrl:
      "https://phongvu.vn/cu-sac-nhanh-apple-iphone-20w-usb-c-md3j4za-a--s250413908",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Sản phẩm Apple.",
  },
  {
    id: "20000000-0000-4000-8000-000000000007",
    sku: "PV-260300920",
    name: "Thiết bị định vị Apple AirTag 2 4 Pack (MFEA4VN/A)",
    brand: "Apple",
    category: "Sản phẩm Apple",
    priceOriginal: 2990000,
    priceSale: 2490000,
    imageUrl:
      "https://lh3.googleusercontent.com/uWM3mpkSkzVwq7RIe-vhiXOdbA0ZhwsZwTSgcuJsM3UYRPEC4g0IGMa0T6pmO2AyBL2N1rPiLix-H6rQ0HVMisbOOGVf6kXK",
    sourceUrl:
      "https://phongvu.vn/thiet-bi-dinh-vi-apple-airtag-2-4-pack-mfea4vn-a--s260300920",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Sản phẩm Apple.",
  },
  {
    id: "20000000-0000-4000-8000-000000000008",
    sku: "PV-260300209",
    name: "iPad Air M4 11 inch Wi-Fi 256GB 2026",
    brand: "Apple",
    category: "Sản phẩm Apple",
    priceOriginal: 23790000,
    priceSale: 22490000,
    imageUrl:
      "https://lh3.googleusercontent.com/PYCv8q0ezIEy2QpFA975DYRGImNZpmJcRBvgp92P0W0V2LXy6_GktnQmOoCIYAfUeIOqOw_6oesOwjjuuhkl3Sa1yA11bCcolw",
    sourceUrl: "https://phongvu.vn/ipad-air-m4-11-inch-wi-fi-256gb--p852965",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Sản phẩm Apple.",
  },
  {
    id: "20000000-0000-4000-8000-000000000009",
    sku: "PV-260300536",
    name: "MacBook Air M5 13 inch 2026 (10 CPU/ 10 GPU/ 16GB/ 1TB)",
    brand: "Apple",
    category: "Sản phẩm Apple",
    priceOriginal: 44490000,
    priceSale: 42990000,
    imageUrl:
      "https://lh3.googleusercontent.com/HkzJTV4x3BZQP_wymE-JWuOpH1Dk8nXhhR3RqIAjAqdwySMlwTjAyPYaC2NkAqrrskQWwyCPkMJO-nlXFUpKIkmQiGcm7KE",
    sourceUrl:
      "https://phongvu.vn/macbook-air-13-m5-10-cpu-10-gpu-16gb-1tb--p853250",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Sản phẩm Apple.",
  },
  {
    id: "20000000-0000-4000-8000-000000000010",
    sku: "PV-260300565",
    name: "MacBook Pro M5 Max 16 inch 2026 (18 CPU/ 32 GPU/ 36GB/ 2TB)",
    brand: "Apple",
    category: "Sản phẩm Apple",
    priceOriginal: 119990000,
    priceSale: 117990000,
    imageUrl:
      "https://lh3.googleusercontent.com/q6u4WMW29K8CX9YnaWOeFW9_cJkhB9_qgNXhp9NOp3mE1u3_Eo4p_5jF_oNPmx7Og_vcW6_wPOEYI6N1VzNgknICgSs-06s",
    sourceUrl:
      "https://phongvu.vn/macbook-pro-16-m5-max-18-cpu-32-gpu-36gb-2tb--p853261",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Sản phẩm Apple.",
  },
  {
    id: "20000000-0000-4000-8000-000000000011",
    sku: "PV-250401988",
    name: "Màn hình Asus TUF VG279QE5A 27 inch (Full HD/ IPS/ 146Hz/ 1 ms)",
    brand: "Asus",
    category: "Màn hình máy tính",
    priceOriginal: 3290000,
    priceSale: 2790000,
    imageUrl:
      "https://lh3.googleusercontent.com/4FXUO2n5YVq7k1v9hh7lqt2JDOa4Rw0CyrH-N_6jMgxO4qmGI8_LyAHw6CbRG1TZ6xCu9ImXbWfoKFHmq8-2yZAaA3YSZg8-",
    sourceUrl: "https://phongvu.vn/man-hinh-asus-tuf-vg279qe5a--s250401988",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Màn hình máy tính.",
  },
  {
    id: "20000000-0000-4000-8000-000000000012",
    sku: "PV-250302281",
    name: "Màn hình Gigabyte G25F2 24.5 inch (Full HD/ IPS/ 200Hz/ 1 ms)",
    brand: "Gigabyte",
    category: "Màn hình máy tính",
    priceOriginal: 3390000,
    priceSale: 2790000,
    imageUrl:
      "https://lh3.googleusercontent.com/hNHW93vpqK3Va5QJaXUuAiJBiUJBOBeu39HOOScpRnWjLzc88eKXi8Y_-wG2Ua_RL3pKYBC-nVZH8B7Ie5GnNuxyhzMivelX",
    sourceUrl: "https://phongvu.vn/man-hinh-gigabyte-g25f2--s250302281",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Màn hình máy tính.",
  },
  {
    id: "20000000-0000-4000-8000-000000000013",
    sku: "PV-231101845",
    name: "Màn hình LG 27MR400-B 27 inch (Full HD/ IPS/ 100Hz/ 5 ms)",
    brand: "LG",
    category: "Màn hình máy tính",
    priceOriginal: 3090000,
    priceSale: 2990000,
    imageUrl:
      "https://lh3.googleusercontent.com/b3Pkr4n798j6vIoSsO-VoxIaJKBJ_sTswA5EJIvU19QgGsTuQ5BakJ7so6jlX361al_dIdnX1fPpZqUHRIxBY7bEjW7RisKj",
    sourceUrl: "https://phongvu.vn/man-hinh-lg-27mr400-b--s231101845",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Màn hình máy tính.",
  },
  {
    id: "20000000-0000-4000-8000-000000000014",
    sku: "PV-250645993",
    name: "Màn hình Lenovo L27qe 27 inch (2K/ IPS/ 100Hz/ 6 ms)",
    brand: "Lenovo",
    category: "Màn hình máy tính",
    priceOriginal: 3590000,
    priceSale: 3090000,
    imageUrl:
      "https://lh3.googleusercontent.com/o0Qj2sJgjrUXe2n5TIAog2hU9c5ExrdHj4yzhjhKiB4pHzWihIf0yFO19hstX4TQlBzMHjX-ziWzdUZtlIp58hhKHeWUjoJU",
    sourceUrl: "https://phongvu.vn/man-hinh-lenovo-l27qe--s250645993",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Màn hình máy tính.",
  },
  {
    id: "20000000-0000-4000-8000-000000000015",
    sku: "PV-251113499",
    name: "Màn hình Asus VU249HFI-W 23.8 inch (Full HD/ IPS/ 100Hz/ 1 ms)",
    brand: "Asus",
    category: "Màn hình máy tính",
    priceOriginal: 3490000,
    priceSale: 3290000,
    imageUrl:
      "https://lh3.googleusercontent.com/7CR5QwPRQZpNwCxEvgveSkoz7SoaAmh9SXQ60ZMQOCc-vxBe7gLU0Q1OQXaoN0JMB3qPVAPM6DcKKhaHGgQD4e2agzPLUupZ6A",
    sourceUrl: "https://phongvu.vn/man-hinh-asus-vu249hfi-w--s251113499",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Màn hình máy tính.",
  },
  {
    id: "20000000-0000-4000-8000-000000000016",
    sku: "PV-260602392",
    name: "PC PV Home Office MT A30235 (AMD Ryzen 3 3200G/ 1 x 8GB/ 256GB SSD/ Free DOS)",
    brand: "Phong Vũ",
    category: "PC - Máy tính bàn",
    priceOriginal: 9990000,
    priceSale: 6990000,
    imageUrl:
      "https://lh3.googleusercontent.com/7vfWLZRbVRvYxiFKD2FwtOfkyG2GoDbDGo2lfmnfsq2s7apqI7ZNIGdg6N8V4PGI96a8VdB8SYG1iziq4-GbKGPU9t_OFGI",
    sourceUrl:
      "https://phongvu.vn/may-tinh-de-ban-pc-phong-vu-home-office-mt-a30235-amd-ryzen-3-3200g-1x8gb-d4-ssd-256gb-free-dos--s260602392",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog PC - Máy tính bàn.",
  },
  {
    id: "20000000-0000-4000-8000-000000000017",
    sku: "PV-260507141",
    name: "PC Asus BNUC15CRLIP00000 (Intel® U300/ 16GB DDR5/ 512GB SSD/ No OS) (90AR0101-M00060)",
    brand: "Asus",
    category: "PC - Máy tính bàn",
    priceOriginal: 16990000,
    priceSale: 16190000,
    imageUrl:
      "https://lh3.googleusercontent.com/yOmhuv_s2pwfcejkim8KSPXTA3N2S-KeOXdrLHvPSXxTLUOvEKrWehwaZQdHUBUPiZBFLHuTRnE19StWu-TsyOT2-DRp-fOsqQ",
    sourceUrl: "https://phongvu.vn/pc-asus-nuc-bnuc15crlip00000--s260507141",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog PC - Máy tính bàn.",
  },
  {
    id: "20000000-0000-4000-8000-000000000018",
    sku: "PV-260302469",
    name: "PC Lenovo ThinkCentre neo 50s Gen 6 (Intel® Core™ Ultra 5-225/ 16GB DDR5/ 512GB SSD/ Win 11 Home SL, English) (13DM003RVN)",
    brand: "Lenovo",
    category: "PC - Máy tính bàn",
    priceOriginal: 23990000,
    imageUrl:
      "https://lh3.googleusercontent.com/tUAqktpz6Dfvh31ipx9AjGMb3HNiBHY2PvYPbgb1xW1mbKDEjxw-K8A2eYKvZHiuQr2xaYHLI9Q0W9ALf6QAp8n85eBo40FrUA",
    sourceUrl:
      "https://phongvu.vn/pc-lenovo-thinkcentre-neo-50s-gen-6-13dm003rvn--s260302469",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog PC - Máy tính bàn.",
  },
  {
    id: "20000000-0000-4000-8000-000000000019",
    sku: "PV-251209500",
    name: "PC PV Gaming Cupid TM029 (Intel Core i5-12400F/ GeForce RTX 5050/ 1 x 8GB/ 1TB SSD/ Free DOS)",
    brand: "Phong Vũ",
    category: "PC - Máy tính bàn",
    priceOriginal: 29990000,
    priceSale: 27990000,
    imageUrl:
      "https://lh3.googleusercontent.com/azjMoOPINq-iX1C-3-H1gpSeToHdxZVmh-AzMOdRns-nh7ReQXDzTDB5E5S38UC9M6UTZoZlIOtkSqGXpyve5wR8vlYytuv-",
    sourceUrl: "https://phongvu.vn/pc-pv-gaming-cupid-tm029--s251209500",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog PC - Máy tính bàn.",
  },
  {
    id: "20000000-0000-4000-8000-000000000020",
    sku: "PV-260303443",
    name: "PC PV Gaming Cupid TM031 (Intel Core i5-14600K/ GeForce RTX 5060Ti/ 2 x 16GB/ 1TB SSD/ Free DOS)",
    brand: "Phong Vũ",
    category: "PC - Máy tính bàn",
    priceOriginal: 64990000,
    priceSale: 55990000,
    imageUrl:
      "https://lh3.googleusercontent.com/n8qAeG0wnMM9_ORWksDQM6T7Bgn5P1bYnc7geYXis1pTr0JoEuku4VkdmTQKtYNahm2mqkxPJxxW5WFucA1W3pDME2SBeKyw",
    sourceUrl: "https://phongvu.vn/pc-pv-gaming-cupid-tm031--s260303443",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog PC - Máy tính bàn.",
  },
  {
    id: "20000000-0000-4000-8000-000000000021",
    sku: "PV-260508557",
    name: "Keo tản nhiệt Arctic MX-4",
    brand: "Arctic",
    category: "Phụ kiện",
    priceOriginal: 99000,
    priceSale: 89000,
    imageUrl:
      "https://lh3.googleusercontent.com/y-qN9_cizLC7Gk81csY4TqwrGUlavx56XDMEa2komnjVM25vxteNM4mtzCceIJTjiiRgJTJxd3Ot3ahHdTxRq6YMaZLMbGE6wA",
    sourceUrl: "https://phongvu.vn/keo-tan-nhiet-arctic-mx-4--s260508557",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Phụ kiện.",
  },
  {
    id: "20000000-0000-4000-8000-000000000022",
    sku: "PV-260602177",
    name: "Cáp HDMI 2.1 8K Ugreen HD150 1.5m (40179)",
    brand: "Ugreen",
    category: "Phụ kiện",
    priceOriginal: 219000,
    priceSale: 190000,
    imageUrl:
      "https://lh3.googleusercontent.com/FkJzJRrqRuP1VhOp39Yzy5pHY2VtDfZizldFLEqb-wOlNkMrLTvETcQHBFZoPiCihKqAYdp4slDbp2peD-bD2gTkszkf_Fmj",
    sourceUrl:
      "https://phongvu.vn/cap-ugreen-hdmi-2-1-48gbps-8k60hz-earc-hdr-hd150-40179-15m--s260602177",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Phụ kiện.",
  },
  {
    id: "20000000-0000-4000-8000-000000000023",
    sku: "PV-260507117",
    name: "Bộ chia/ Hub Baseus UltraJoy Series 6-in-1 USB-C sang HDMI4K@60Hz+3*USB 3.0+PD+RJ45, Xám",
    brand: "Baseus",
    category: "Phụ kiện",
    priceOriginal: 590000,
    priceSale: 349000,
    imageUrl:
      "https://lh3.googleusercontent.com/UGcciSutZcp_feQacpXCs6hcDazu_zOU8FOkKmKZf8XkEs-0ywYBpsGawo2aFqZ37hcJa1W4DX7H7xm9e7-wuVFSMg6DDI2R",
    sourceUrl:
      "https://phongvu.vn/bo-chia-hub-baseus-ultrajoy-series-6-port-type-c-to-hdmi4k-60hz-1-usb-3-0-3-pd-1-rj45-1-mau-xam--s260507117",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Phụ kiện.",
  },
  {
    id: "20000000-0000-4000-8000-000000000024",
    sku: "PV-260602209",
    name: "Cáp DisplayPort 1.4 to HDMI 8K Ugreen DP115 2m (80397)",
    brand: "Ugreen",
    category: "Phụ kiện",
    priceOriginal: 639000,
    priceSale: 590000,
    imageUrl:
      "https://lh3.googleusercontent.com/6JDqmGP71Z6YOSlwDC9A42s__yQcxy0BkJ0M38eGFQAZcSAL_xxNfsER5nRRGcAorcmsziL8WL_IEWmrFFIkmtbcke5R4a8s",
    sourceUrl:
      "https://phongvu.vn/cap-ugreen-displayport-1-4-to-hdmi-8k-60hz-4k-120hz-dp115-80397-2m--s260602209",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Phụ kiện.",
  },
  {
    id: "20000000-0000-4000-8000-000000000025",
    sku: "PV-260602205",
    name: "Pin sạc dự phòng Mophie Qi2 powerstation stand 10000mAh - Black - 401118251",
    brand: "Mophie",
    category: "Phụ kiện",
    priceOriginal: 2990000,
    imageUrl:
      "https://lh3.googleusercontent.com/1QQZFcmzNDzc3SS0aS_yuwK4IfTHBs-l5fNE51zGzrSEBUvjUnjMX-Ld3GvX5N1NsbiIPgURdECWSv1PsUxIM02WLLK2Tj6H",
    sourceUrl:
      "https://phongvu.vn/pin-sac-du-phong-mophie-qi2-powerstation-stand-10000mah-black-401118251--s260602205",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Phụ kiện.",
  },
  {
    id: "20000000-0000-4000-8000-000000000026",
    sku: "PV-260404921",
    name: "Chuột có dây Inphic W1S Silent Instant A704F (Đen)",
    brand: "Inphic",
    category: "Gaming Gear",
    priceOriginal: 259000,
    priceSale: 149000,
    imageUrl:
      "https://lh3.googleusercontent.com/EyTSMn5mEa9Pywwdyew-qtkznlNiIjvMZibKpjBU2MY00_xudzLsNY51dsT2h0AMEdWJJAF6IwKOEEbTZ8r-wfmQS0PGT3fcbw",
    sourceUrl:
      "https://phongvu.vn/chuot-co-day-inphic-w1s-silent-instant-a704f-den--s260404921",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Gaming Gear.",
  },
  {
    id: "20000000-0000-4000-8000-000000000027",
    sku: "PV-260501483",
    name: "Chuột không dây Gaming Inphic IN9 PixArt PAW3311 (Xanh Trắng)",
    brand: "Inphic",
    category: "Gaming Gear",
    priceOriginal: 890000,
    priceSale: 549000,
    imageUrl:
      "https://lh3.googleusercontent.com/PzbBZi2MHBicuE_eiisNRAXzfED8zLJ5uJWa6xv3pbX7WHiCZ91ohzNxy58iwDaOxUIiMY2bRUYNoLPeYf2N95C3JaGwfSoR",
    sourceUrl:
      "https://phongvu.vn/chuot-khong-day-gaming-inphic-in9-pixart-paw3311-xanh-trang--s260501483",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Gaming Gear.",
  },
  {
    id: "20000000-0000-4000-8000-000000000028",
    sku: "PV-260102098",
    name: "Chuột Gaming Không Dây MCHOSE M7 Ultra PAW3950 (MC-M7-9) (Đen)",
    brand: "Mchose",
    category: "Gaming Gear",
    priceOriginal: 1990000,
    priceSale: 1349000,
    imageUrl:
      "https://lh3.googleusercontent.com/0n_jPKV9uuFVB879-14cFoW_NjGi2NNWyl63Da7drQ46iLlzhfnVwjfMqsOHdPdLAFNRHScwjCez2Svr-6tVQsxER02cd5tu",
    sourceUrl:
      "https://phongvu.vn/chuot-gaming-khong-day-mchose-m7-ultra-paw3950-mc-m7-9-den--s260102098",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Gaming Gear.",
  },
  {
    id: "20000000-0000-4000-8000-000000000029",
    sku: "PV-260200465",
    name: "Bàn phím cơ Gaming có dây ASUS ROG Strix Scope II X NXSW Snow Switch V2 90MP03XF-BKUA20 (Đen)",
    brand: "Asus",
    category: "Gaming Gear",
    priceOriginal: 5290000,
    priceSale: 2999000,
    imageUrl:
      "https://lh3.googleusercontent.com/BRd9GBVXpObUbCCVo4pIZ0ZjXWsD9ZAAimbxb9jpnF4l-5ssnR7WmYqS3Dme9rCy4n6QjLg-nra4IecTjwi6_FTWA5MF7yta",
    sourceUrl:
      "https://phongvu.vn/ban-phim-co-gaming-co-day-asus-rog-strix-scope-ii-x-nxsw-snow-switch-v2-90mp03xf-bkua20-den--s260200465",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Gaming Gear.",
  },
  {
    id: "20000000-0000-4000-8000-000000000030",
    sku: "PV-260201508",
    name: "Bàn phím cơ Gaming có dây Corsair MAKR PRO 75 MGX v2 CH-91CE21G-NA2 (Đen)",
    brand: "Corsair",
    category: "Gaming Gear",
    priceOriginal: 9990000,
    priceSale: 6499000,
    imageUrl:
      "https://lh3.googleusercontent.com/lpHl_TTsYxlfD4CXxVBkfrzZa5nLn-pdw-tHTgaeRd9oInTUdWgF_VA63Y1vI-CXkX5Q-X3Vlu5CbkVzXouKdkhlb9iz56Q",
    sourceUrl:
      "https://phongvu.vn/ban-phim-co-gaming-co-day-corsair-makr-pro-75-mgx-v2-ch-91ce21g-na2-den--s260201508",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Gaming Gear.",
  },
  {
    id: "20000000-0000-4000-8000-000000000031",
    sku: "PV-260200510",
    name: "Tai nghe có dây Havit E336C Type-C (Đen)",
    brand: "Havit",
    category: "Thiết bị âm thanh",
    priceOriginal: 160000,
    priceSale: 99000,
    imageUrl:
      "https://lh3.googleusercontent.com/QyayYml9oiBso06fkTylQepnwoIoalczH_mvHuxSqv-k4mEbNcN8EWEIG7Jvi70PRLJpbLQroZV63mjjZLyZKf6dSFsP8O_A",
    sourceUrl:
      "https://phongvu.vn/tai-nghe-co-day-havit-e336c-type-c-den--s260200510",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Thiết bị âm thanh.",
  },
  {
    id: "20000000-0000-4000-8000-000000000032",
    sku: "PV-260400563",
    name: "Tai nghe Gaming không dây choàng đầu E-Dra EH497W (Đen)",
    brand: "E-Dra",
    category: "Thiết bị âm thanh",
    priceOriginal: 790000,
    priceSale: 449000,
    imageUrl:
      "https://lh3.googleusercontent.com/-rEZcLLhRF6a_cZ5Q_v2stHUwlnD1ZakgiFuyR_37wP5_ETWLAP8OCw2_pjgYp10fWKPSiPFALWIc04Hfd6Yv9huCThI4vcX",
    sourceUrl:
      "https://phongvu.vn/tai-nghe-gaming-khong-day-choang-dau-e-dra-eh497w-den--s260400563",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Thiết bị âm thanh.",
  },
  {
    id: "20000000-0000-4000-8000-000000000033",
    sku: "PV-251208420",
    name: "Tai nghe Gaming có dây Razer Hammerhead V3 RZ12-05590200-R3AC - White Edition",
    brand: "Razer",
    category: "Thiết bị âm thanh",
    priceOriginal: 1690000,
    priceSale: 1189000,
    imageUrl:
      "https://lh3.googleusercontent.com/KRh7pprZuju8MYDY7p3FM1GxkcZRSBLk1QqlErz4RAwSh1bIQ7jRzdIJ2lGCaSNIzGclDlj2-UvZmGYKhZtRAmyS6KPEKLck",
    sourceUrl:
      "https://phongvu.vn/tai-nghe-gaming-co-day-razer-hammerhead-v3-rz12-05590200-r3ac-white-edition--s251208420",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Thiết bị âm thanh.",
  },
  {
    id: "20000000-0000-4000-8000-000000000034",
    sku: "PV-260302434",
    name: "Loa thanh LG Soundbar S60TR",
    brand: "LG",
    category: "Thiết bị âm thanh",
    priceOriginal: 5490000,
    priceSale: 3390000,
    imageUrl:
      "https://lh3.googleusercontent.com/Ota0nXkbgUMOAjK-pHBQr0zlHxcqGzxTql1GCoQuag9GfJo7KOvajbY7HXFSJIFaBC0BYGq9DCWZVtX9ETDQ-uZytrCa8q8RSQ",
    sourceUrl: "https://phongvu.vn/loa-thanh-lg-soundbar-s60tr--s260302434",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Thiết bị âm thanh.",
  },
  {
    id: "20000000-0000-4000-8000-000000000035",
    sku: "PV-260508571",
    name: "Tai nghe chụp tai Sony 1000X The Collexion WH-1000XX/WZE (Trắng)",
    brand: "Sony",
    category: "Thiết bị âm thanh",
    priceOriginal: 16990000,
    imageUrl:
      "https://lh3.googleusercontent.com/y4RIh3x2b3oRLT-EuMdTpkHcA2vPYmCWQOvriRzIXpIDRiCv7KVuEs5-2uEDK7EKxfbry6Akh8UiEPqfU9RIU-jcVIPZjOI",
    sourceUrl:
      "https://phongvu.vn/tai-nghe-chup-tai-sony-1000x-the-collexion-wh-1000xx-wze-trang--s260508571",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Thiết bị âm thanh.",
  },
  {
    id: "20000000-0000-4000-8000-000000000036",
    sku: "PV-250308633",
    name: "Mực máy in phun Brother BTD100Y",
    brand: "Brother",
    category: "Thiết bị văn phòng",
    priceOriginal: 190000,
    priceSale: 169000,
    imageUrl:
      "https://lh3.googleusercontent.com/Fpn35iCKu3FGp4qbLpHT9fTDkhzzhW8O_P_9gMSFrURx1ht0z3u6-XP_dETtjgwbkmhH4Xw-5KMjDz5TcZjDckF1KsCm-2xYXw",
    sourceUrl: "https://phongvu.vn/muc-may-in-phun-brother-btd100y--s250308633",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Thiết bị văn phòng.",
  },
  {
    id: "20000000-0000-4000-8000-000000000037",
    sku: "PV-251101977",
    name: "Bảng treo đồ HyperWork PG02 Đỏ",
    brand: "Hyper Work",
    category: "Thiết bị văn phòng",
    priceOriginal: 619000,
    priceSale: 590000,
    imageUrl:
      "https://lh3.googleusercontent.com/zSttOjbt22PIHxY9pSSZC91l9MC6FxTPc4NR78Bma9K3i-v95uH2kz2bjiGpNwoVa4d00p7MUhCbCGXguRt2aqWDhUovW6KcKQ",
    sourceUrl: "https://phongvu.vn/bang-treo-do-hyperwork-pg02-do--s251101977",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Thiết bị văn phòng.",
  },
  {
    id: "20000000-0000-4000-8000-000000000038",
    sku: "PV-251005784",
    name: "Bộ kết nối màn hình không dây ViewShare WPD-900",
    brand: "ViewSonic",
    category: "Thiết bị văn phòng",
    priceOriginal: 4990000,
    priceSale: 2690000,
    imageUrl:
      "https://lh3.googleusercontent.com/7dtdvHJTLiLvGvdlrPzmZz2jX19yYaVusq6JtpDnDYeh4ZqzAvNbsuK0IeX3CyvtwiKZr03cLfZVwzi5RSCTZtmC23KLXKOB",
    sourceUrl:
      "https://phongvu.vn/bo-ket-noi-man-hinh-khong-day-viewshare-wpd-900--s251005784",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Thiết bị văn phòng.",
  },
  {
    id: "20000000-0000-4000-8000-000000000039",
    sku: "PV-251202912",
    name: "Máy đếm tiền OUDIS 9191NEW (Kiểm tra tiền giả, siêu giả)",
    brand: "Oudis",
    category: "Thiết bị văn phòng",
    priceOriginal: 7990000,
    priceSale: 5990000,
    imageUrl:
      "https://lh3.googleusercontent.com/dRClpnrAmMTJRXOVBvF4zJq_nhsnx2gqgf5RNvXdfQ0_fUNUN7fl6Gyztkuz0Szzm5Bj-6hi3IyUSLtwXuE-uJAtKau8mwur",
    sourceUrl:
      "https://phongvu.vn/may-dem-tien-oudis-9191new-kiem-tra-tien-gia-sieu-gia--s251202912",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Thiết bị văn phòng.",
  },
  {
    id: "20000000-0000-4000-8000-000000000040",
    sku: "PV-250203252",
    name: "Máy in phun màu đa năng HP OfficeJet Pro 9730 (537P5C)",
    brand: "HP",
    category: "Thiết bị văn phòng",
    priceOriginal: 13990000,
    priceSale: 13690000,
    imageUrl:
      "https://lh3.googleusercontent.com/TLBHDgkRqV78QChDbxK3DwDl4YIAKes0Zs8RTSJz_Ei21MfbtlgtDZgXabSQKhUijkYsnI7dSm6LQ2WXHCI84E8GRFnm4d8",
    sourceUrl:
      "https://phongvu.vn/may-in-phun-mau-da-nang-hp-officejet-pro-9730-537p5c--s250203252",
    description:
      "Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog Thiết bị văn phòng.",
  },
];

const categoryLabels = new Map([
  ["Sản phẩm Apple", "Sản phẩm Apple"],
  ["Màn hình máy tính", "Màn hình máy tính"],
  ["PC - Máy tính bàn", "PC - Máy tính bàn"],
  ["Phụ kiện", "Phụ kiện"],
  ["Thiết bị âm thanh", "Thiết bị âm thanh"],
  ["Thiết bị văn phòng", "Thiết bị văn phòng"],
]);

function categoryLabel(category: string): string {
  return categoryLabels.get(category) ?? category;
}

export const demoProducts: Product[] = marketRows.map((row) => {
  const category = categoryLabel(row.category);

  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    brand: row.brand,
    category,
    subcategory: category,
    priceOriginal: row.priceOriginal,
    priceSale: row.priceSale,
    installmentAvailable: row.priceOriginal >= 3000000,
    specs: {
      source: "Phong Vũ",
      checkedAt: "2026-07-05",
    },
    description: `Giá tham chiếu theo Phong Vũ ngày 05/07/2026, dùng cho catalog ${category}.`,
    imageUrls: [row.imageUrl],
    rating: 4.7,
    reviewCount: 50,
    warrantyMonths: category === "Phụ kiện" ? 12 : 24,
    warrantyDetails: "Bảo hành chính hãng theo chính sách Phong Vũ.",
    stockStatus: "in_stock",
    sourceUrl: row.sourceUrl,
    dataVersion: "phongvu-market-2026-07-05",
    lastSeenAt: marketCatalogCheckedAt,
    confidence: 0.98,
    createdAt: marketCatalogCheckedAt,
    updatedAt: marketCatalogCheckedAt,
  };
});

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function productText(product: Product): string {
  return normalize(
    [
      product.name,
      product.brand,
      product.category,
      product.subcategory,
      product.description,
      product.sku,
    ]
      .filter(Boolean)
      .join(" "),
  );
}

export function searchDemoProducts(
  params: {
    category?: string;
    priceMin?: number;
    priceMax?: number;
    query?: string;
    brand?: string;
    excludedBrands?: string[];
    ramMinGb?: number;
    storageMinGb?: number;
    dedicatedGpuRequired?: boolean;
    gpuVramMinGb?: number;
    weightMaxKg?: number;
    refreshRateMin?: number;
    stock?: string | null;
  } = {},
): Product[] {
  const query = params.query?.trim() ? normalize(params.query) : undefined;
  const category = params.category?.trim()
    ? normalize(params.category)
    : undefined;
  const brand = params.brand?.trim() ? normalize(params.brand) : undefined;
  const excludedBrands = (params.excludedBrands ?? []).map(normalize);

  return demoProducts.filter((product) => {
    const price = product.priceSale ?? product.priceOriginal;
    if (category && normalize(product.category) !== category) return false;
    if (brand && !normalize(product.brand).includes(brand)) return false;
    if (excludedBrands.includes(normalize(product.brand))) return false;
    if (params.priceMin !== undefined && price < params.priceMin) return false;
    if (params.priceMax !== undefined && price > params.priceMax) return false;
    if (params.stock && product.stockStatus !== params.stock) return false;
    if (query && !productText(product).includes(query)) return false;
    return true;
  });
}

export function getDemoProductById(productId: string): Product | null {
  return demoProducts.find((product) => product.id === productId) ?? null;
}

export const demoWarranties = [
  {
    code: "standard_12m",
    name: "Bảo hành tiêu chuẩn chính hãng 12 tháng",
    description:
      "Chính sách bảo hành theo tiêu chuẩn của nhà sản xuất, áp dụng cho phần lớn linh kiện, màn hình và laptop phổ thông.",
    durationMonths: 12,
    exchangePolicy:
      "Lỗi 1 đổi 1 trong vòng 30 ngày đầu tiên đối với lỗi phần cứng từ nhà sản xuất.",
    termsAndConditions:
      "Sản phẩm còn nguyên tem bảo hành, không bị rơi vỡ, móp méo, vào nước hay chập cháy do sử dụng sai nguồn điện. Cần cung cấp hóa đơn mua hàng.",
  },
  {
    code: "standard_24m",
    name: "Bảo hành tiêu chuẩn chính hãng 24 tháng",
    description:
      "Chính sách bảo hành mở rộng theo tiêu chuẩn hãng, áp dụng cho các sản phẩm linh kiện cao cấp, màn hình, hoặc laptop bảo hành 2 năm.",
    durationMonths: 24,
    exchangePolicy:
      "Lỗi 1 đổi 1 trong vòng 30 ngày đầu tiên đối với lỗi phần cứng từ nhà sản xuất.",
    termsAndConditions:
      "Sản phẩm phải được sử dụng đúng cách, không bị can thiệp cơ học/phần cứng từ bên thứ 3. Tem bảo hành còn nguyên vẹn.",
  },
  {
    code: "standard_36m",
    name: "Bảo hành chính hãng 36 tháng",
    description:
      "Chính sách bảo hành dài hạn, thường áp dụng cho các dòng ổ cứng, RAM, bo mạch chủ, CPU.",
    durationMonths: 36,
    exchangePolicy:
      "Lỗi 1 đổi 1 trong vòng 30 ngày đầu tiên đối với lỗi phần cứng từ nhà sản xuất.",
    termsAndConditions:
      "Sản phẩm không có dấu hiệu cháy nổ, biến dạng vật lý. Đảm bảo điều kiện tản nhiệt và nguồn điện ổn định.",
  },
  {
    code: "phongvu_care",
    name: "Gói bảo hành mở rộng Phong Vũ Care",
    description:
      "Gói bảo vệ toàn diện cho điện thoại, máy tính bảng, laptop trước các rủi ro hư hỏng vô ý.",
    durationMonths: 12,
    exchangePolicy:
      "Hỗ trợ đổi thân máy tương đương hoặc trợ giá đổi máy mới nếu chi phí sửa chữa vượt quá 80% giá trị máy.",
    termsAndConditions:
      "Bao gồm các lỗi rơi vỡ, nứt kính, vào nước (trường hợp nhà sản xuất từ chối bảo hành). Mức độ hỗ trợ sửa chữa phụ thuộc vào giám định thực tế.",
  },
  {
    code: "accessories_standard",
    name: "Bảo hành phụ kiện tiêu chuẩn",
    description:
      "Chính sách bảo hành áp dụng cho chuột, bàn phím, tai nghe, cáp sạc.",
    durationMonths: 12,
    exchangePolicy:
      "Lỗi 1 đổi 1 đối với các lỗi kỹ thuật trong suốt thời hạn bảo hành.",
    termsAndConditions:
      "Không bảo hành đứt dây cáp, hao mòn tự nhiên (bong tróc đệm tai, mờ chữ), đứt/gãy cổng kết nối, hoặc chuột bị double-click do sử dụng quá tải (tùy dòng).",
  },
];
