"use client";
import React, { useState, useRef } from "react";
import Link from "next/link";
import { formatVnd } from "@/lib/format";
import type { ConversationMessage, AgentAction } from "@/core/types/agent";
import { getSessionId } from "@/lib/session";
import { useCart } from "@/lib/useCart";
import type {
  IAgoraRTCClient,
  IMicrophoneAudioTrack,
  IRemoteAudioTrack,
} from "agora-rtc-sdk-ng";

export function AIChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ConversationMessage[]>([
    {
      id: "0",
      role: "assistant",
      content: "Xin chào! Tôi có thể tư vấn sản phẩm gì cho bạn hôm nay?",
      timestamp: new Date(),
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);

  const { addProduct, removeProduct } = useCart();

  const handleActionConfirmation = (msgId: string, action: AgentAction) => {
    if (action.type === "add_to_cart" && action.productSnapshot) {
      addProduct(action.productSnapshot, action.quantity || 1);
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id === msgId) {
            return {
              ...m,
              content: "Đã thêm sản phẩm vào giỏ hàng thành công!",
              payload: {
                type: "action_success",
                product_id: action.productId,
              },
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

    if (!messageText.trim() || isLoading) return;

    const userMsg: ConversationMessage = {
      // eslint-disable-next-line react-hooks/purity
      id: window.crypto.randomUUID
        ? window.crypto.randomUUID()
        : Math.random().toString(36),
      role: "user",
      content: messageText,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: messageText,
          sessionId: getSessionId(),
        }),
      });
      const data = await response.json();

      // Extract the message and the first payload if available
      const messageContent = data.message || data.content || "";
      const primaryPayload =
        data.payloads && data.payloads.length > 0
          ? data.payloads[0]
          : data.payload;

      setMessages((prev) => [
        ...prev,
        {
          id:
            data.id ||
            (window.crypto.randomUUID
              ? window.crypto.randomUUID()
              : Math.random().toString(36)),
          role: "assistant",
          content: messageContent,
          payload: primaryPayload,
          timestamp: new Date(),
        },
      ]);
    } catch (error) {
      console.error(error);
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
          Trợ lý ảo Phong Vũ
        </h3>
        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          <button
            title="Gọi Voice"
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
            {isVoiceActive ? "⏹ Kết thúc" : "📞 Gọi Voice"}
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

            {msg.payload?.type === "product_cards" && (
              <div
                style={{ display: "flex", flexDirection: "column", gap: "8px" }}
              >
                {msg.payload.products.map((pc, idx) => (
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
                          <img
                            src={pc.product.imageUrls[0]}
                            style={{
                              maxWidth: "100%",
                              maxHeight: "100%",
                              objectFit: "contain",
                            }}
                            alt=""
                          />
                        ) : (
                          <span style={{ fontSize: "10px", color: "#999" }}>
                            No Img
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
                            pc.product.priceSale || pc.product.priceOriginal,
                          )}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {msg.payload?.type === "action_success" && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  marginTop: "4px",
                }}
              >
                <button
                  onClick={() =>
                    (msg.payload as { product_id?: string })?.product_id &&
                    removeProduct(
                      (msg.payload as { product_id?: string }).product_id!,
                    )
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
                  Hoàn tác (Undo)
                </button>
              </div>
            )}

            {msg.payload?.type === "action_confirmation" &&
              (msg.payload as { action: AgentAction }).action && (
                <div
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
                        (msg.payload as { action: AgentAction }).action,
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
                    Xác nhận thêm vào giỏ
                  </button>
                </div>
              )}

            {msg.payload?.type === "clarification" && msg.payload.options && (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "8px",
                  marginTop: "4px",
                }}
              >
                {msg.payload.options.map((option: string, idx: number) => (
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
            AI đang phân tích...
          </div>
        )}
      </div>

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
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
          placeholder="Nhập câu hỏi..."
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
          disabled={!input.trim() || isLoading}
          style={{
            backgroundColor: input.trim() ? "#0065EE" : "#ccc",
            color: "#fff",
            border: "none",
            borderRadius: "50%",
            width: "40px",
            height: "40px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: input.trim() ? "pointer" : "not-allowed",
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
