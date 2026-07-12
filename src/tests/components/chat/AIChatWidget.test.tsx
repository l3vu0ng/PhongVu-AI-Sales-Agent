import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { AIChatWidget } from "@/components/chat/AIChatWidget";

vi.mock("next/image", () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) =>
    React.createElement("img", { ...props, alt: props.alt ?? "" }),
}));

// Mock session
vi.mock("@/infrastructues/session", () => ({
  getSessionId: vi.fn(() => "test-session-id"),
}));

function mockResponse(data: unknown): Response {
  return {
    json: async () => data,
  } as unknown as Response;
}

describe("AIChatWidget", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:preview-image");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);

    // Default fetch mock that just returns empty object for any unknown endpoint
    global.fetch = vi.fn().mockImplementation(async (): Promise<Response> => {
      return mockResponse({});
    });
  });

  it("sends sessionId in chat request", async () => {
    vi.spyOn(global, "fetch").mockImplementation(
      async (url): Promise<Response> => {
        if (url === "/api/chat") {
          return mockResponse({ id: "1", role: "assistant", content: "hello" });
        }
        return mockResponse({});
      },
    );

    render(<AIChatWidget />);

    // Open widget
    fireEvent.click(screen.getByRole("button"));

    // Type and send
    const input = screen.getByPlaceholderText(
      "Ask anything or upload a product image...",
    );
    fireEvent.change(input, { target: { value: "hi" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        "/api/chat",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining('"sessionId":"test-session-id"'),
        }),
      );
    });
  });

  it("renders clarification payload", async () => {
    vi.spyOn(global, "fetch").mockImplementation(
      async (url): Promise<Response> => {
        if (url === "/api/chat") {
          return mockResponse({
            id: "2",
            role: "assistant",
            content: "Which one?",
            payload: {
              type: "clarification",
              options: ["Option A", "Option B"],
            },
          });
        }
        return mockResponse({});
      },
    );

    render(<AIChatWidget />);
    fireEvent.click(screen.getByRole("button"));
    const input = screen.getByPlaceholderText(
      "Ask anything or upload a product image...",
    );
    fireEvent.change(input, { target: { value: "help" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("Option A")).not.toBeNull();
      expect(screen.getByText("Option B")).not.toBeNull();
    });
  });

  it("renders action_success payload with Undo button and clicks it", async () => {
    vi.spyOn(global, "fetch").mockImplementation(
      async (url): Promise<Response> => {
        if (url === "/api/chat") {
          return mockResponse({
            id: "3",
            role: "assistant",
            content: "Added to cart.",
            payload: {
              type: "action_success",
              action: "add_to_cart",
              product_id: "prod-1",
            },
          });
        }
        return mockResponse({});
      },
    );

    render(<AIChatWidget />);
    fireEvent.click(screen.getByRole("button"));
    const input = screen.getByPlaceholderText(
      "Ask anything or upload a product image...",
    );
    fireEvent.change(input, { target: { value: "add" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      const undoBtn = screen.getByText("Undo");
      expect(undoBtn).not.toBeNull();
      fireEvent.click(undoBtn);
    });
  });

  it("renders clarification payload and clicks an option", async () => {
    vi.spyOn(global, "fetch").mockImplementation(
      async (url): Promise<Response> => {
        if (url === "/api/chat") {
          return mockResponse({
            id: "4",
            role: "assistant",
            content: "Which one?",
            payload: {
              type: "clarification",
              options: ["Option X"],
            },
          });
        }
        return mockResponse({});
      },
    );

    render(<AIChatWidget />);
    fireEvent.click(screen.getByRole("button"));
    const input = screen.getByPlaceholderText(
      "Ask anything or upload a product image...",
    );
    fireEvent.change(input, { target: { value: "help" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      const optionBtn = screen.getByText("Option X");
      expect(optionBtn).not.toBeNull();
      fireEvent.click(optionBtn);
      expect(global.fetch).toHaveBeenCalledWith(
        "/api/chat",
        expect.objectContaining({
          body: expect.stringContaining('"message":"Option X"'),
        }),
      );
    });
  });

  it("renders product_cards payload", async () => {
    vi.spyOn(global, "fetch").mockImplementation(
      async (url): Promise<Response> => {
        if (url === "/api/chat") {
          return mockResponse({
            id: "5",
            role: "assistant",
            content: "Here are products:",
            payload: {
              type: "product_cards",
              products: [
                {
                  product: {
                    id: "p1",
                    name: "Laptop Pro",
                    priceOriginal: 20000000,
                    priceSale: 18000000,
                    imageUrls: ["img1.jpg"],
                  },
                  confidence: 0.9,
                  reasoning: "Good",
                },
                {
                  product: {
                    id: "p2",
                    name: "Laptop Basic",
                    priceOriginal: 10000000,
                  },
                  confidence: 0.8,
                  reasoning: "Cheap",
                },
              ],
            },
          });
        }
        return mockResponse({});
      },
    );

    render(<AIChatWidget />);
    fireEvent.click(screen.getByRole("button"));
    const input = screen.getByPlaceholderText(
      "Ask anything or upload a product image...",
    );
    fireEvent.change(input, { target: { value: "show laptops" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("Laptop Pro")).not.toBeNull();
      expect(screen.getByText("Laptop Basic")).not.toBeNull();
      expect(screen.getByText("No Image")).not.toBeNull();
    });
  });

  it("renders product cards from payload arrays", async () => {
    vi.spyOn(global, "fetch").mockImplementation(
      async (url): Promise<Response> => {
        if (url === "/api/chat") {
          return mockResponse({
            message: "Top matches for you.",
            payloads: [
              {
                type: "message",
                markdown: "Top matches for you.",
              },
              {
                type: "product_cards",
                products: [
                  {
                    product: {
                      id: "p3",
                      name: "Laptop Expert",
                      priceOriginal: 22000000,
                      priceSale: 19990000,
                      imageUrls: ["img3.jpg"],
                    },
                    reasonCodes: ["use_case_fit", "budget_fit"],
                  },
                ],
              },
            ],
          });
        }
        return mockResponse({});
      },
    );

    render(<AIChatWidget />);
    fireEvent.click(screen.getByRole("button"));
    const input = screen.getByPlaceholderText(
      "Ask anything or upload a product image...",
    );
    fireEvent.change(input, { target: { value: "need a laptop" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("Top matches for you.")).not.toBeNull();
      expect(screen.getByText("Laptop Expert")).not.toBeNull();
    });
  });

  it("uploads image before sending chat request", async () => {
    vi.spyOn(global, "fetch").mockImplementation(
      async (url): Promise<Response> => {
        if (url === "/api/chat/upload") {
          return {
            ok: true,
            json: async () => ({
              attachmentId: "attachment-1",
              signedPreviewUrl: "https://preview.test",
              expiresAt: "2026-07-08T00:00:00.000Z",
            }),
          } as Response;
        }

        if (url === "/api/chat") {
          return {
            ok: true,
            json: async () => ({
              id: "assistant-1",
              content: "Found a close match.",
            }),
          } as Response;
        }

        return {
          ok: true,
          json: async () => ({}),
        } as Response;
      },
    );

    render(<AIChatWidget />);
    fireEvent.click(screen.getByRole("button"));

    const uploadButton = screen.getByTitle("Upload image");
    const fileInput = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;

    const file = new File([new Uint8Array([1, 2, 3])], "camera.jpg", {
      type: "image/jpeg",
    });

    fireEvent.click(uploadButton);
    fireEvent.change(fileInput, { target: { files: [file] } });

    const input = screen.getByPlaceholderText(
      "Ask anything or upload a product image...",
    );
    fireEvent.change(input, { target: { value: "find this product" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        "/api/chat/upload",
        expect.objectContaining({
          method: "POST",
          body: expect.any(FormData),
        }),
      );
      expect(global.fetch).toHaveBeenCalledWith(
        "/api/chat",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining('"attachmentId":"attachment-1"'),
        }),
      );
    });
  });

  it("handles pasting an image into the input field", async () => {
    render(<AIChatWidget />);
    fireEvent.click(screen.getByRole("button"));

    const input = screen.getByPlaceholderText(
      "Ask anything or upload a product image...",
    );

    const file = new File([new Uint8Array([1, 2, 3])], "pasted.jpg", {
      type: "image/jpeg",
    });

    fireEvent.paste(input, {
      clipboardData: {
        items: [
          {
            type: "image/jpeg",
            getAsFile: () => file,
          },
        ],
      },
    });

    await waitFor(() => {
      expect(screen.getByText("pasted.jpg")).not.toBeNull();
    });
  });

  it("handles non-JSON error response from upload API gracefully", async () => {
    vi.spyOn(global, "fetch").mockImplementation(
      async (url): Promise<Response> => {
        if (url === "/api/chat/upload") {
          return {
            ok: false,
            status: 500,
            headers: {
              get: () => "text/html",
            },
            text: async () => "Internal Server Error",
            json: async () => {
              throw new SyntaxError("Unexpected end of JSON input");
            },
          } as unknown as Response;
        }
        return mockResponse({});
      },
    );

    render(<AIChatWidget />);
    fireEvent.click(screen.getByRole("button"));

    const uploadButton = screen.getByTitle("Upload image");
    const fileInput = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;

    const file = new File([new Uint8Array([1, 2, 3])], "camera.jpg", {
      type: "image/jpeg",
    });

    fireEvent.click(uploadButton);
    fireEvent.change(fileInput, { target: { files: [file] } });

    const input = screen.getByPlaceholderText(
      "Ask anything or upload a product image...",
    );
    fireEvent.change(input, { target: { value: "find this product" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("camera.jpg")).not.toBeNull();
      expect(
        screen.getByText("Image upload failed. Please try another file."),
      ).not.toBeNull();
    });
  });
});
