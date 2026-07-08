"use client";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { formatVnd } from "@/lib/format";
import type { ConversationMessage, AgentAction } from "@/core/types/agent";
import { getSessionId } from "@/lib/session";
import { useCart } from "@/lib/useCart";
import type {
  IAgoraRTCClient,
  IMicrophoneAudioTrack,
  IRemoteAudioTrack,
} from "agora-rtc-sdk-ng";

const CHAT_IMAGE_UPLOAD_MAX_BYTES = 8 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

type PendingImageAttachment = {
  file: File;
  previewUrl: string;
  uploadedAttachmentId?: string;
  uploadError?: string;
};

function generateId() {
  if (typeof window !== "undefined" && window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }
  return Math.random().toString(36).substring(2);
}

export function AIChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ConversationMessage[]>([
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

  // Voice State
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const rtcClientRef = useRef<IAgoraRTCClient | null>(null);
  const localAudioTrackRef = useRef<IMicrophoneAudioTrack | null>(null);

  const clearPendingImage = () => {
    if (pendingImage?.previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(pendingImage.previewUrl);
    }
    setPendingImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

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
    const data = await response.json();
    if (!response.ok || !data.attachmentId) {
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

  const startVoiceCall = async () => {
    try {
      setIsVoiceActive(true);
      const sessionId = getSessionId();
      const channelName = `call-${sessionId}`;

      // 1. Get Token
      const tokenRes = await fetch("/api/voice/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channelName }),
      });
      const tokenData = await tokenRes.json();
      if (!tokenData.token) throw new Error("No token returned");

      // 2. Init Agora Client
      const AgoraRTC = (await import("agora-rtc-sdk-ng")).default;
      rtcClientRef.current = AgoraRTC.createClient({
        mode: "rtc",
        codec: "vp8",
      });

      rtcClientRef.current.on("user-published", async (user, mediaType) => {
        await rtcClientRef.current?.subscribe(user, mediaType);
        if (mediaType === "audio") {
          const remoteAudioTrack = user.audioTrack as IRemoteAudioTrack;
          remoteAudioTrack.play();
        }
      });

      // 3. Join Channel & Publish Audio
      const appId = process.env.NEXT_PUBLIC_AGORA_APP_ID || "";
      await rtcClientRef.current.join(
        appId,
        channelName,
        tokenData.token,
        null,
      );
      localAudioTrackRef.current = await AgoraRTC.createMicrophoneAudioTrack();
      await rtcClientRef.current.publish([localAudioTrackRef.current]);

      // 4. Trigger Agent to join
      await fetch("/api/voice/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channelName }),
      });
    } catch (error) {
      console.error("Voice call failed:", error);
      endVoiceCall();
    }
  };

  const endVoiceCall = async () => {
    setIsVoiceActive(false);
    localAudioTrackRef.current?.close();
    localAudioTrackRef.current = null;
    await rtcClientRef.current?.leave();
    rtcClientRef.current = null;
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
          sessionId: getSessionId(),
          attachmentId,
        }),
      });
      const data = await response.json();

      const messageContent = data.message || data.content || "";
      const payloads = Array.isArray(data.payloads)
        ? data.payloads
        : data.payload
          ? [data.payload]
          : [];
      const primaryPayload = payloads[0];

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
        },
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
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) {
    return (
      <button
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
            title="Voice Call"
            onClick={isVoiceActive ? endVoiceCall : startVoiceCall}
            style={{
              background: "none",
              border: "none",
              color: isVoiceActive ? "#ff4d4f" : "#fff",
              cursor: "pointer",
              fontSize: "14px",
              display: "flex",
              alignItems: "center",
              gap: "4px",
            }}
          >
            {isVoiceActive ? "⏹ End" : "📞 Voice"}
          </button>
          <button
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
                }}
              >
                {msg.content}
              </div>
            )}

            {msg.attachments?.map((attachment) =>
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

            {(msg.payloads ?? (msg.payload ? [msg.payload] : [])).map(
              (payload, payloadIndex) => {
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
                      {payload.products.map((pc, idx) => (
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

                if (payload.type === "action_confirmation" && payload.action) {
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
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
          placeholder="Ask anything or upload a product image..."
          style={{
            flex: 1,
            padding: "10px 12px",
            border: "1px solid #e0e0e0",
            borderRadius: "20px",
            outline: "none",
            fontSize: "14px",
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
