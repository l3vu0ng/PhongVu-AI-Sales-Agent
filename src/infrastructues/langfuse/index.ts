import { Langfuse } from "langfuse";

// Initialize Langfuse with credentials from .env.local
export const langfuse = new Langfuse({
  secretKey: process.env.LANGFUSE_SECRET_KEY,
  publicKey: process.env.LANGFUSE_PUBLIC_KEY,
  baseUrl:
    process.env.LANGFUSE_BASE_URL ||
    process.env.LANGFUSE_HOST ||
    "https://cloud.langfuse.com",
});

// Make sure to flush on shutdown
if (typeof process !== "undefined" && process.on) {
  process.on("beforeExit", () => langfuse.flush());
}
