"use client";

import { useState } from "react";

import type { StoredChatMessage } from "@/types";

const greeting: StoredChatMessage = {
  role: "assistant",
  content: "Hi, I am ShopMind. Tell me what you are shopping for.",
  timestamp: new Date().toISOString()
};

export function useChat() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<StoredChatMessage[]>([greeting]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendMessage(content: string) {
    const trimmed = content.trim();
    if (!trimmed || loading) return;

    const userMessage: StoredChatMessage = {
      role: "user",
      content: trimmed,
      timestamp: new Date().toISOString()
    };

    setMessages((current) => [...current, userMessage]);
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, sessionId })
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to send message.");
      }

      setSessionId(payload.sessionId);
      setMessages((current) => [...current, payload.message]);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to send message.";
      setError(message);
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: message,
          timestamp: new Date().toISOString()
        }
      ]);
    } finally {
      setLoading(false);
    }
  }

  return {
    messages,
    loading,
    error,
    sendMessage
  };
}
