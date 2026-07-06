export function addVietnameseAccents(text: string | undefined | null): string {
  if (!text) return "";
  let result = text;
  result = result.replace(
    /san pham chinh hang phan phoi boi Phong Vu, day du phu kien theo hop/gi,
    "Sản phẩm chính hãng phân phối bởi Phong Vũ, đầy đủ phụ kiện theo hộp",
  );
  return result;
}

export function mapSpecKey(key: string): string {
  const dict: Record<string, string> = {
    cpu: "CPU",
    ram: "RAM",
    vga: "VGA",
    screen: "Màn hình",
    storage: "Ổ cứng",
    os: "Hệ điều hành",
    battery: "Pin",
    weight: "Khối lượng",
  };
  return dict[key.toLowerCase()] || key;
}

export function filterSpecKeys(key: string): boolean {
  const ignoreList = ["id", "_id", "createdat", "updatedat", "productid"];
  return !ignoreList.includes(key.toLowerCase());
}
