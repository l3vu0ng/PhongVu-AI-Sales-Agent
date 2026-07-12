"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { formatVnd } from "@/infrastructues/format";
import type {
  AgentAction,
  AgentPayload,
  ConversationMessage,
  MessageAttachment,
  ProductCard,
} from "@/core/types/agent";
import { getSessionId } from "@/infrastructues/session";
import { useCart } from "@/infrastructues/useCart";

const CHAT_IMAGE_UPLOAD_MAX_BYTES = 8 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

type PendingImageAttachment = {
  file: File;
  previewUrl: string;
  uploadedAttachmentId?: string;
  uploadError?: string;
};

type ProductActionTarget = {
  productId?: string;
  id?: string;
  label?: string;
  name?: string;
  url?: string;
  href?: string;
};

type ProductActionSuggestion = {
  type?: string;
  action?: string;
  productId?: string;
  productIds?: string[];
  label?: string;
};

type ProductActionsPayload = {
  type: "product_actions";
  question?: string;
  prompt?: string;
  products?: ProductActionTarget[];
  actions?: Array<ProductActionSuggestion | string>;
};

type ChatMessage = ConversationMessage & {
  isStreaming?: boolean;
};

function generateId() {
  if (typeof window !== "undefined" && window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }
  return Math.random().toString(36).substring(2);
}

function getProductActionType(action: ProductActionSuggestion | string) {
  if (typeof action === "string") return action;
  return action.type || action.action || "";
}

function getProductTargetUrl(product: ProductActionTarget) {
  return (
    product.url ||
    product.href ||
    `/products/${product.productId || product.id}`
  );
}

function getProductTargetId(product: ProductActionTarget) {
  return product.productId || product.id;
}

function getProductTargetLabel(product: ProductActionTarget, index: number) {
  return product.label || product.name || `Product ${index + 1}`;
}

function openProductUrl(url: string) {
  window.open(url, "_blank", "noopener,noreferrer");
}

function readCurrentProductId() {
  if (typeof window === "undefined") return undefined;
  return (window as Window & { __pvCurrentProductId?: string })
    .__pvCurrentProductId;
}

function getProductActionLabel(
  action: ProductActionSuggestion | string,
  index: number,
) {
  if (typeof action !== "string") {
    return action.label || getProductActionType(action);
  }

  const labels: Record<string, string> = {
    open_all_products: "Open all products",
    open_product_detail: `Open product ${index + 1}`,
    compare_products: "Compare products",
    check_stock: "Check stock",
    check_price: "Check price",
    check_promotions: "Check promotions",
    add_to_cart: "Add to cart",
  };

  return labels[action] ?? action;
}

function getProductActionProductId(action: ProductActionSuggestion | string) {
  return typeof action === "string" ? undefined : action.productId;
}

function StreamingText({
  content,
  onComplete,
  onUpdate,
}: {
  content: string;
  onComplete?: () => void;
  onUpdate?: () => void;
}) {
<<<<<<< HEAD
  const [displayedText, setDisplayedText] = useState("");
  const [prevContent, setPrevContent] = useState(content);
  const onUpdateRef = useRef(onUpdate);

  if (content !== prevContent) {
    setPrevContent(content);
    setDisplayedText("");
  }

  useEffect(() => {
    onUpdateRef.current = onUpdate;
  }, [onUpdate]);

  useEffect(() => {
    let index = 0;
    const interval = setInterval(() => {
      if (index < content.length) {
        setDisplayedText((prev) => prev + content[index]);
        index++;
        onUpdateRef.current?.();
      } else {
        clearInterval(interval);
        onComplete?.();
      }
    }, 12);
=======
  useEffect(() => {
    onUpdate?.();
    onComplete?.();
  }, [content, onComplete, onUpdate]);
>>>>>>> 0b6ca6a (feat(agent): implement product-action control flow and verify tickets)

  return <>{content}</>;
}

export function AIChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "0",
      role: "assistant",
      content:
        "Hello! Tell me what you need, or upload a product photo and I will look for the closest match.",
      timestamp: new Date(),
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [pendingImage, setPendingImage] =
    useState<PendingImageAttachment | null>(null);

  const { addProduct, removeProduct } = useCart();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    if (typeof messagesEndRef.current?.scrollIntoView === "function") {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const adjustTextareaHeight = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
  };

  useEffect(() => {
    adjustTextareaHeight();
  }, [input]);

  useEffect(() => {
    return () => {
      if (pendingImage?.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(pendingImage.previewUrl);
      }
    };
  }, [pendingImage]);

  const handleActionConfirmation = (msgId: string, action: AgentAction) => {
    if (action.type === "add_to_cart" && action.productSnapshot) {
      addProduct(action.productSnapshot, action.quantity || 1);
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id === msgId) {
            const successPayload = {
              type: "action_success" as const,
              product_id: action.productId,
            };
            return {
              ...m,
              content: "Added to cart successfully.",
              payload: successPayload,
              payloads: [successPayload],
            };
          }
          return m;
        }),
      );
    }
  };

  const clearPendingImage = () => {
    if (pendingImage?.previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(pendingImage.previewUrl);
    }
    setPendingImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleImageFile = (file: File) => {
    if (!ACCEPTED_IMAGE_TYPES.has(file.type)) {
      setPendingImage({
        file,
        previewUrl: "",
        uploadError: "Only JPG, PNG, or WEBP images are supported.",
      });
      return;
    }

    if (file.size > CHAT_IMAGE_UPLOAD_MAX_BYTES) {
      setPendingImage({
        file,
        previewUrl: "",
        uploadError: "Image too large. Maximum size is 8 MB.",
      });
      return;
    }

    const previewUrl =
      typeof URL.createObjectURL === "function"
        ? URL.createObjectURL(file)
        : "";

    setPendingImage({
      file,
      previewUrl,
    });
  };

  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    handleImageFile(file);
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = event.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.indexOf("image") !== -1) {
        const file = item.getAsFile();
        if (file) {
          handleImageFile(file);
          event.preventDefault();
          break;
        }
      }
    }
  };

  const uploadPendingImage = async (): Promise<string | undefined> => {
    if (!pendingImage) return undefined;
    if (pendingImage.uploadedAttachmentId) {
      return pendingImage.uploadedAttachmentId;
    }

    const formData = new FormData();
    formData.set("sessionId", getSessionId());
    formData.set("file", pendingImage.file);

    const response = await fetch("/api/chat/upload", {
      method: "POST",
      body: formData,
    });

    let data: { attachmentId?: string; error?: string } | null = null;
    try {
      data = await response.json();
    } catch {
      // Ignore JSON parsing errors
    }

    if (!response.ok || !data || !data.attachmentId) {
      const errorMessage =
        data?.error || "Image upload failed. Please try another file.";
      setPendingImage((current) =>
        current ? { ...current, uploadError: errorMessage } : current,
      );
      throw new Error(errorMessage);
    }

    setPendingImage((current) =>
      current
        ? {
            ...current,
            uploadedAttachmentId: data.attachmentId,
            uploadError: undefined,
          }
        : current,
    );

    return data.attachmentId as string;
  };

  const sendMessage = async (e: React.FormEvent | string) => {
    const messageText = typeof e === "string" ? e : input;
    if (typeof e !== "string") e.preventDefault();

    const hasText = messageText.trim().length > 0;
    const hasImage = Boolean(pendingImage);
    if ((!hasText && !hasImage) || isLoading || pendingImage?.uploadError)
      return;

    const currentPendingImage = pendingImage;

    const userMsg: ConversationMessage = {
      id: generateId(),
      role: "user",
      content: hasText
        ? messageText
        : "Please identify this product from the image.",
      attachments: currentPendingImage
        ? [
            {
              id: currentPendingImage.uploadedAttachmentId || generateId(),
              type: "image",
              contentType: currentPendingImage.file.type,
              previewUrl: currentPendingImage.previewUrl,
              status: currentPendingImage.uploadError ? "failed" : "uploaded",
            },
          ]
        : undefined,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      const attachmentId = hasImage ? await uploadPendingImage() : undefined;
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: hasText ? messageText : undefined,
          conversationId: getSessionId(),
          sessionId: getSessionId(),
          attachmentId,
          currentProductId: readCurrentProductId(),
        }),
      });
      const data = (await response.json()) as {
        id?: string;
        message?: string;
        content?: string;
        payload?: AgentPayload;
        payloads?: AgentPayload[];
        attachments?: MessageAttachment[];
      };

      const messageContent = data.message || data.content || "";
      const payloads = Array.isArray(data.payloads)
        ? data.payloads
        : data.payload
          ? [data.payload]
          : [];
      const primaryPayload = payloads[0];
      const hasProductActions = payloads.some(
        (payload) => payload?.type === "product_actions",
      );

      setMessages((prev) => [
        ...prev,
        {
          id: data.id || generateId(),
          role: "assistant",
          content: messageContent,
          payload: primaryPayload,
          payloads,
          attachments: data.attachments,
          timestamp: new Date(),
          isStreaming: !hasProductActions,
        } satisfies ChatMessage,
      ]);
      clearPendingImage();
    } catch (error) {
      console.error(error);
      setMessages((prev) => [
        ...prev,
        {
          id: generateId(),
          role: "assistant",
          content:
            "I could not process that image yet. Please try again or describe the product.",
          timestamp: new Date(),
          isStreaming: true,
        } satisfies ChatMessage,
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) {
    return (
      <button
        aria-label="Open AI assistant"
        onClick={() => setIsOpen(true)}
        style={{
          position: "fixed",
          bottom: "24px",
          right: "24px",
          width: "56px",
          height: "56px",
          borderRadius: "50%",
          backgroundColor: "#0065EE",
          color: "white",
          border: "none",
          boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
          cursor: "pointer",
          zIndex: 9999,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg
          width="24"
          height="24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8 10h.01M12 10h.01M16 10h.01M21 16.5A2.5 2.5 0 0118.5 19H7.5l-4.5 3V5.5A2.5 2.5 0 015.5 3h13A2.5 2.5 0 0121 5.5v11z"
          ></path>
        </svg>
      </button>
    );
  }

  return (
    <div
      style={{
        position: "fixed",
        bottom: "24px",
        right: "24px",
        width: "350px",
        height: "500px",
        backgroundColor: "#fff",
        borderRadius: "12px",
        boxShadow: "0 8px 24px rgba(0,0,0,0.15)",
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        border: "1px solid #e0e0e0",
      }}
    >
      {/* Header */}
      <div
        style={{
          backgroundColor: "#0065EE",
          color: "#fff",
          padding: "16px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 600 }}>
          Phong Vu AI Assistant
        </h3>
        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          <button
            aria-label="Close AI assistant"
            onClick={() => setIsOpen(false)}
            style={{
              background: "none",
              border: "none",
              color: "#fff",
              cursor: "pointer",
              fontSize: "20px",
            }}
          >
            ✕
          </button>
        </div>
      </div>

      {/* Message List */}
      <div
        style={{
          flex: 1,
          padding: "16px",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          backgroundColor: "#f9f9f9",
        }}
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            style={{
              alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              maxWidth: "85%",
            }}
          >
            {msg.content && (
              <div
                style={{
                  backgroundColor: msg.role === "user" ? "#0065EE" : "#e9ecef",
                  color: msg.role === "user" ? "#fff" : "#333",
                  padding: "12px 16px",
                  borderRadius:
                    msg.role === "user"
                      ? "16px 16px 4px 16px"
                      : "16px 16px 16px 4px",
                  fontSize: "14px",
                  lineHeight: 1.5,
                  whiteSpace: "pre-wrap",
                }}
              >
                {msg.role === "assistant" && msg.isStreaming ? (
                  <StreamingText
                    content={msg.content}
                    onUpdate={scrollToBottom}
                    onComplete={() => {
                    onComplete={() => {
                      setMessages((prev: any) =>
                        prev.map((m: any) =>
                          m.id === msg.id ? { ...m, isStreaming: false } : m,
                        ),
                      );
                      setTimeout(scrollToBottom, 50);
                    }}
                  />
                ) : (
                  msg.content
                )}
              </div>
            )}

            {!msg.isStreaming &&
              msg.attachments?.map((attachment: any) =>
                attachment.type === "image" && attachment.previewUrl ? (
                  <div
                    key={attachment.id}
                    style={{
                      backgroundColor: "#fff",
                      border: "1px solid #e0e0e0",
                      borderRadius: "12px",
                      padding: "8px",
                    }}
                  >
                    <Image
                      src={attachment.previewUrl}
                      alt="Uploaded product"
                      width={attachment.width ?? 220}
                      height={attachment.height ?? 220}
                      unoptimized
                      style={{
                        width: "100%",
                        maxHeight: "220px",
                        objectFit: "contain",
                        borderRadius: "8px",
                        display: "block",
                      }}
                    />
                  </div>
                ) : null,
              )}

            {!msg.isStreaming &&
              (msg.payloads ?? (msg.payload ? [msg.payload] : [])).map(
                (payload: any, payloadIndex: number) => {
                  if (payload.type === "product_cards") {
                    return (
                      <div
                        key={`${msg.id}-payload-${payloadIndex}`}
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "8px",
                        }}
                      >
                        {payload.products.map((pc: any, idx: number) => (
                          <Link
                            key={idx}
                            href={`/products/${pc.product.id}`}
                            style={{ textDecoration: "none" }}
                          >
                            <div
                              style={{
                                display: "flex",
                                gap: "12px",
                                backgroundColor: "#fff",
                                border: "1px solid #e0e0e0",
                                borderRadius: "8px",
                                padding: "8px",
                                alignItems: "center",
                              }}
                            >
                              <div
                                style={{
                                  width: "60px",
                                  height: "60px",
                                  backgroundColor: "#f4f4f4",
                                  borderRadius: "4px",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                }}
                              >
                                {pc.product.imageUrls?.[0] ? (
                                  <Image
                                    src={pc.product.imageUrls[0]}
                                    width={60}
                                    height={60}
                                    unoptimized
                                    style={{
                                      maxWidth: "100%",
                                      maxHeight: "100%",
                                      objectFit: "contain",
                                    }}
                                    alt=""
                                  />
                                ) : (
                                  <span
                                    style={{ fontSize: "10px", color: "#999" }}
                                  >
                                    No Image
                                  </span>
                                )}
                              </div>
                              <div
                                style={{
                                  flex: 1,
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "4px",
                                }}
                              >
                                <strong
                                  style={{
                                    fontSize: "13px",
                                    color: "#333",
                                    display: "-webkit-box",
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: "vertical",
                                    overflow: "hidden",
                                  }}
                                >
                                  {pc.product.name}
                                </strong>
                                <span
                                  style={{
                                    color: "#d71920",
                                    fontSize: "13px",
                                    fontWeight: 600,
                                  }}
                                >
                                  {formatVnd(
                                    pc.product.priceSale ||
                                      pc.product.priceOriginal,
                                  )}
                                </span>
                              </div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    );
                  }

                  if (payload.type === "product_actions") {
                    const productActions = payload as ProductActionsPayload;
                    const products = productActions.products ?? [];

                    const handleProductAction = (
                      action: ProductActionSuggestion | string,
                    ) => {
                      const actionType = getProductActionType(action);

                      if (actionType === "open_all_products") {
                        products.forEach((product) => {
                          openProductUrl(getProductTargetUrl(product));
                        });
                        return;
                      }

                      if (actionType === "open_product_detail") {
                        const target = products.find(
                          (product) =>
                            getProductTargetId(product) ===
                            getProductActionProductId(action),
                        );
                        if (target) {
                          openProductUrl(getProductTargetUrl(target));
                        }
                      }
                    };

                    return (
                      <div
                        key={`${msg.id}-payload-${payloadIndex}`}
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "8px",
                          backgroundColor: "#fff",
                          border: "1px solid #e0e0e0",
                          borderRadius: "8px",
                          padding: "10px",
                        }}
                      >
                        {(productActions.question || productActions.prompt) && (
                          <div
                            style={{
                              color: "#333",
                              fontSize: "13px",
                              fontWeight: 600,
                            }}
                          >
                            {productActions.question || productActions.prompt}
                          </div>
                        )}
                        {productActions.actions && (
                          <div
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              gap: "8px",
                            }}
                          >
                            {productActions.actions.map((action, idx) => {
                              const actionType = getProductActionType(action);
                              const label = getProductActionLabel(action, idx);
                              const isOpenAction =
                                actionType === "open_all_products" ||
                                actionType === "open_product_detail";

                              return (
                                <button
                                  key={`${actionType}-${getProductActionProductId(action) ?? idx}`}
                                  type="button"
                                  onClick={() =>
                                    isOpenAction
                                      ? handleProductAction(action)
                                      : sendMessage(label)
                                  }
                                  style={{
                                    backgroundColor: isOpenAction
                                      ? "#0065EE"
                                      : "#fff",
                                    color: isOpenAction ? "#fff" : "#0065EE",
                                    border: "1px solid #0065EE",
                                    borderRadius: "16px",
                                    padding: "6px 12px",
                                    cursor: "pointer",
                                    fontSize: "13px",
                                    fontWeight: 600,
                                  }}
                                >
                                  {label}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        {products.length > 0 && (
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: "4px",
                            }}
                          >
                            {products.map((product, index) => (
                              <Link
                                key={getProductTargetId(product) ?? index}
                                href={getProductTargetUrl(product)}
                                style={{
                                  color: "#0065EE",
                                  fontSize: "13px",
                                  textDecoration: "underline",
                                }}
                              >
                                {getProductTargetLabel(product, index)}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  }

                  if (payload.type === "action_success") {
                    return (
                      <div
                        key={`${msg.id}-payload-${payloadIndex}`}
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "8px",
                          marginTop: "4px",
                        }}
                      >
                        <button
                          onClick={() =>
                            payload.product_id &&
                            removeProduct(payload.product_id)
                          }
                          style={{
                            backgroundColor: "#fff",
                            color: "#d71920",
                            border: "1px solid #d71920",
                            borderRadius: "4px",
                            padding: "6px 12px",
                            cursor: "pointer",
                            fontSize: "13px",
                            fontWeight: 600,
                          }}
                        >
                          Undo
                        </button>
                      </div>
                    );
                  }

                  if (
                    payload.type === "action_confirmation" &&
                    payload.action
                  ) {
                    return (
                      <div
                        key={`${msg.id}-payload-${payloadIndex}`}
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "8px",
                          marginTop: "4px",
                        }}
                      >
                        <button
                          onClick={() =>
                            handleActionConfirmation(
                              msg.id,
                              payload.action as AgentAction,
                            )
                          }
                          style={{
                            backgroundColor: "#0065EE",
                            color: "#fff",
                            border: "none",
                            borderRadius: "4px",
                            padding: "6px 12px",
                            cursor: "pointer",
                            fontSize: "13px",
                            fontWeight: 600,
                          }}
                        >
                          Confirm add to cart
                        </button>
                      </div>
                    );
                  }

                  if (payload.type === "clarification" && payload.options) {
                    return (
                      <div
                        key={`${msg.id}-payload-${payloadIndex}`}
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "8px",
                          marginTop: "4px",
                        }}
                      >
                        {payload.options.map((option: string, idx: number) => (
                          <button
                            key={idx}
                            onClick={() => sendMessage(option)}
                            style={{
                              backgroundColor: "#fff",
                              color: "#0065EE",
                              border: "1px solid #0065EE",
                              borderRadius: "16px",
                              padding: "6px 12px",
                              cursor: "pointer",
                              fontSize: "13px",
                            }}
                          >
                            {option}
                          </button>
                        ))}
                      </div>
                    );
                  }

                  return null;
                },
              )}
          </div>
        ))}
        <div ref={messagesEndRef} />
        {isLoading && (
          <div
            style={{
              alignSelf: "flex-start",
              color: "#999",
              fontSize: "12px",
              fontStyle: "italic",
            }}
          >
            Analyzing...
          </div>
        )}
      </div>

      {pendingImage && (
        <div
          style={{
            padding: "12px 12px 0",
            backgroundColor: "#fff",
          }}
        >
          <div
            style={{
              border: "1px solid #e0e0e0",
              borderRadius: "12px",
              padding: "10px",
              display: "flex",
              gap: "10px",
              alignItems: "center",
            }}
          >
            {pendingImage.previewUrl ? (
              <Image
                src={pendingImage.previewUrl}
                alt="Pending upload"
                width={56}
                height={56}
                unoptimized
                style={{
                  width: "56px",
                  height: "56px",
                  objectFit: "cover",
                  borderRadius: "8px",
                }}
              />
            ) : (
              <div
                style={{
                  width: "56px",
                  height: "56px",
                  borderRadius: "8px",
                  backgroundColor: "#f4f4f4",
                }}
              />
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: "13px",
                  fontWeight: 600,
                  color: "#333",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {pendingImage.file.name}
              </div>
              <div style={{ fontSize: "12px", color: "#666" }}>
                {Math.round(pendingImage.file.size / 1024)} KB
              </div>
              {pendingImage.uploadError && (
                <div style={{ fontSize: "12px", color: "#d71920" }}>
                  {pendingImage.uploadError}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={clearPendingImage}
              style={{
                background: "none",
                border: "none",
                color: "#666",
                cursor: "pointer",
                fontSize: "18px",
              }}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={sendMessage}
        style={{
          padding: "12px",
          borderTop: "1px solid #eee",
          display: "flex",
          gap: "8px",
          backgroundColor: "#fff",
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleImageSelect}
          style={{ display: "none" }}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isLoading}
          title="Upload image"
          style={{
            backgroundColor: "#fff",
            color: "#0065EE",
            border: "1px solid #d0ddff",
            borderRadius: "50%",
            width: "40px",
            height: "40px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: isLoading ? "not-allowed" : "pointer",
            flexShrink: 0,
          }}
        >
          +
        </button>
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onPaste={handlePaste}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage(input);
            }
          }}
          disabled={isLoading}
          placeholder="Ask anything or upload a product image..."
          style={{
            flex: 1,
            padding: "10px 12px",
            border: "1px solid #e0e0e0",
            borderRadius: "20px",
            outline: "none",
            fontSize: "14px",
            backgroundColor: "#ffffff",
            color: "#333333",
            resize: "none",
            height: "40px",
            minHeight: "40px",
            maxHeight: "120px",
            lineHeight: "20px",
            overflowY: "auto",
          }}
        />
        <button
          type="submit"
          disabled={
            (!input.trim() && !pendingImage) ||
            isLoading ||
            !!pendingImage?.uploadError
          }
          style={{
            backgroundColor:
              input.trim() || (pendingImage && !pendingImage.uploadError)
                ? "#0065EE"
                : "#ccc",
            color: "#fff",
            border: "none",
            borderRadius: "50%",
            width: "40px",
            height: "40px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor:
              input.trim() || (pendingImage && !pendingImage.uploadError)
                ? "pointer"
                : "not-allowed",
          }}
        >
          <svg
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
            ></path>
          </svg>
        </button>
      </form>
    </div>
  );
}
