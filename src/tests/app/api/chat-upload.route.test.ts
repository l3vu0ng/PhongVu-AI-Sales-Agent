import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/chat/upload/route";

const { uploadImageMock } = vi.hoisted(() => ({
  uploadImageMock: vi.fn(),
}));

vi.mock("@/server/agent/image-search/attachmentStore", async () => {
  const actual = await vi.importActual<
    typeof import("@/server/agent/image-search/attachmentStore")
  >("@/server/agent/image-search/attachmentStore");

  return {
    ...actual,
    attachmentStore: {
      uploadImage: uploadImageMock,
    },
  };
});

vi.mock("@/infrastructues/supabase", async () => {
  const actual =
    await vi.importActual<typeof import("@/infrastructues/supabase")>(
      "@/infrastructues/supabase",
    );

  return {
    ...actual,
    isSupabaseConfigured: true,
  };
});

describe("POST /api/chat/upload", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    uploadImageMock.mockResolvedValue({
      attachment: {
        id: "attachment-1",
        contentType: "image/jpeg",
        byteSize: 128,
        expiresAt: new Date("2026-07-08T00:00:00.000Z"),
      },
      conversation: { id: "conversation-1" },
      signedPreviewUrl: "https://preview.test",
    });
  });

  it("uploads supported image files", async () => {
    const formData = new FormData();
    formData.set("sessionId", "session-1");
    formData.set(
      "file",
      new File([new Uint8Array([1, 2, 3])], "product.jpg", {
        type: "image/jpeg",
      }),
    );

    const response = await POST({
      formData: vi.fn().mockResolvedValue(formData),
    } as unknown as Request);

    expect(response.status).toBe(200);
    expect(uploadImageMock).toHaveBeenCalledWith(
      expect.objectContaining({
        sessionId: "session-1",
        contentType: "image/jpeg",
        fileName: "product.jpg",
      }),
    );
  });

  it("rejects unsupported file types", async () => {
    const formData = new FormData();
    formData.set("sessionId", "session-1");
    formData.set(
      "file",
      new File(["hello"], "note.txt", {
        type: "text/plain",
      }),
    );

    const response = await POST({
      formData: vi.fn().mockResolvedValue(formData),
    } as unknown as Request);

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: expect.stringContaining("unsupported file type"),
    });
  });

  it("rejects oversized files", async () => {
    const originalSize = Object.getOwnPropertyDescriptor(
      File.prototype,
      "size",
    );
    Object.defineProperty(File.prototype, "size", {
      configurable: true,
      get() {
        return 8 * 1024 * 1024 + 1;
      },
    });

    const formData = new FormData();
    formData.set("sessionId", "session-1");
    formData.set(
      "file",
      new File([new Uint8Array([1])], "large.jpg", {
        type: "image/jpeg",
      }),
    );

    const response = await POST({
      formData: vi.fn().mockResolvedValue(formData),
    } as unknown as Request);

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: expect.stringContaining("file too large"),
    });

    if (originalSize) {
      Object.defineProperty(File.prototype, "size", originalSize);
    }
  });

  it("rejects missing session id", async () => {
    const formData = new FormData();
    formData.set(
      "file",
      new File([new Uint8Array([1])], "product.jpg", {
        type: "image/jpeg",
      }),
    );

    const response = await POST({
      formData: vi.fn().mockResolvedValue(formData),
    } as unknown as Request);

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: "sessionId is required",
    });
  });
});
