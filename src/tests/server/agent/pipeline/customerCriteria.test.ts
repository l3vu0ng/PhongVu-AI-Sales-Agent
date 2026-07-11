import { describe, it, expect } from "vitest";
import {
  extractCustomerCriteria,
  needsBudgetAndUseCase,
  extractBudgetMax,
} from "@/server/agent/pipeline/customerCriteria";

describe("extractCustomerCriteria — Vietnamese use-case detection", () => {
  it("detects 'học tập' as study use case", () => {
    const result = extractCustomerCriteria("Toi muon mua laptop de hoc tap");
    expect(result.useCase).toContain("study");
  });

  it("detects 'học' (diacritics) as study use case", () => {
    const result = extractCustomerCriteria("laptop để học");
    expect(result.useCase).toContain("study");
  });

  it("detects 'learning' as study use case", () => {
    const result = extractCustomerCriteria("laptop for learning");
    expect(result.useCase).toContain("study");
  });

  it("detects 'làm việc' as office use case", () => {
    const result = extractCustomerCriteria("laptop lam viec van phong");
    expect(result.useCase).toContain("office");
  });

  it("detects 'văn phòng' as office use case", () => {
    const result = extractCustomerCriteria("laptop văn phòng");
    expect(result.useCase).toContain("office");
  });

  it("detects 'chơi game' as gaming use case", () => {
    const result = extractCustomerCriteria("laptop choi game");
    expect(result.useCase).toContain("gaming");
  });

  it("detects 'lập trình' as coding use case", () => {
    const result = extractCustomerCriteria("laptop lap trinh");
    expect(result.useCase).toContain("coding");
  });

  it("detects 'thiết kế' / 'đồ hoạ' as design use case", () => {
    const result = extractCustomerCriteria("laptop thiet ke do hoa");
    expect(result.useCase).toContain("design");
  });
});

describe("extractCustomerCriteria — Vietnamese category detection", () => {
  it("detects 'máy tính xách tay' as Laptop", () => {
    const result = extractCustomerCriteria("toi can may tinh xach tay");
    expect(result.category).toBe("Laptop");
  });

  it("detects 'màn hình' as Monitor", () => {
    const result = extractCustomerCriteria("toi muon mua man hinh");
    expect(result.category).toBe("Monitor");
  });

  it("detects 'tai nghe' as Headphones", () => {
    const result = extractCustomerCriteria("mua tai nghe");
    expect(result.category).toBe("Headphones");
  });
});

describe("extractBudgetMax — Vietnamese budget patterns", () => {
  it("parses 'tầm 17 triệu'", () => {
    expect(extractBudgetMax("tầm 17 triệu")).toBe(17_000_000);
  });

  it("parses 'khoảng 20 triệu'", () => {
    expect(extractBudgetMax("khoảng 20 triệu")).toBe(20_000_000);
  });

  it("parses 'dưới 15 triệu'", () => {
    expect(extractBudgetMax("dưới 15 triệu")).toBe(15_000_000);
  });
});

describe("extractCustomerCriteria structured criteria bridge", () => {
  it("bridges richer search criteria into existing customer criteria fields", () => {
    const result = extractCustomerCriteria(
      "Khong lay MacBook, uu tien ASUS, dung de code web duoi 25 trieu",
    );

    expect(result.category).toBe("Laptop");
    expect(result.budgetMax).toBe(25_000_000);
    expect(result.preferredBrands).toEqual(["ASUS"]);
    expect(result.rejectedBrands).toEqual(["Apple"]);
    expect(result.useCase).toContain("web_development");
  });
});

describe("needsBudgetAndUseCase — relaxed gate", () => {
  it("returns false when category + budget exist (useCase not required)", () => {
    const result = needsBudgetAndUseCase(
      { category: "Laptop", budgetMax: 17_000_000 },
      true,
    );
    expect(result).toBe(false);
  });

  it("returns true when only category exists (no budget, no useCase)", () => {
    const result = needsBudgetAndUseCase({ category: "Laptop" }, true);
    expect(result).toBe(true);
  });

  it("returns false when category + useCase exist (no budget) and not flagged", () => {
    const result = needsBudgetAndUseCase(
      { category: "Laptop", useCase: "study" },
      false,
    );
    expect(result).toBe(false);
  });

  it("returns false when all three exist", () => {
    const result = needsBudgetAndUseCase(
      { category: "Laptop", budgetMax: 17_000_000, useCase: "study" },
      true,
    );
    expect(result).toBe(false);
  });

  it("returns false when no category", () => {
    const result = needsBudgetAndUseCase(undefined, true);
    expect(result).toBe(false);
  });
});
