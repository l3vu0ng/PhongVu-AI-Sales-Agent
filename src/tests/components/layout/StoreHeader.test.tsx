import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StoreHeader } from "@/components/layout/StoreHeader";

vi.mock("@/infrastructues/useCart", () => ({
  useCart: () => ({ count: 0 }),
}));

describe("StoreHeader", () => {
  it("shows the PHONGVU.VN wordmark without the PV circle mark", () => {
    render(<StoreHeader />);

    const homeLink = screen.getByRole("link", { name: "PHONGVU.VN" });
    expect(homeLink.getAttribute("href")).toBe("/");
    expect(screen.queryByText("PV")).toBeNull();
  });
});
