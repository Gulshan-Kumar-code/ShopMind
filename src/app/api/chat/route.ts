import { NextResponse } from "next/server";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import { z } from "zod";

import { getSession } from "@/lib/auth";
import {
  buildChatMessages,
  runShopMindTool,
  shopMindTools
} from "@/lib/chat-utils";
import { chatModel, getOpenAI } from "@/lib/openai";
import { prisma } from "@/lib/prisma";
import type { StoredChatMessage } from "@/types";

const chatSchema = z.object({
  message: z.string().min(1).max(1500),
  sessionId: z.string().optional().nullable()
});

function storedMessages(value: unknown): StoredChatMessage[] {
  return Array.isArray(value)
    ? value.filter(
        (message): message is StoredChatMessage =>
          typeof message === "object" &&
          message !== null &&
          "role" in message &&
          "content" in message &&
          "timestamp" in message
      )
    : [];
}

async function fallbackResponse(message: string) {
  return `I can help with products, orders, and store policies. AI chat is not configured yet, but you asked: "${message}"`;
}

export async function POST(request: Request) {
  try {
    const body = chatSchema.parse(await request.json());
    const session = await getSession();
    const userId = session?.user?.id;
    let chatSession = null;
    let memory: StoredChatMessage[] = [];

    if (userId) {
      chatSession = body.sessionId
        ? await prisma.chatSession.findFirst({
            where: { id: body.sessionId, userId }
          })
        : null;

      chatSession ??= await prisma.chatSession.create({
        data: {
          userId,
          messages: []
        }
      });

      memory = storedMessages(chatSession.messages);
    }

    let assistantContent: string;

    if (!process.env.OPENAI_API_KEY) {
      assistantContent = await fallbackResponse(body.message);
    } else {
      const openai = getOpenAI();
      const messages = buildChatMessages(
        memory.map((message) => ({
          role: message.role,
          content: message.content
        })),
        body.message
      );

      const first = await openai.chat.completions.create({
        model: chatModel,
        messages,
        tools: shopMindTools,
        tool_choice: "auto"
      });

      const assistantMessage = first.choices[0]?.message;

      if (assistantMessage?.tool_calls?.length) {
        messages.push(assistantMessage as ChatCompletionMessageParam);

        for (const toolCall of assistantMessage.tool_calls) {
          const output = await runShopMindTool(
            toolCall.function.name,
            toolCall.function.arguments,
            { userId }
          );

          messages.push({
            role: "tool",
            tool_call_id: toolCall.id,
            content: output
          });
        }

        const second = await openai.chat.completions.create({
          model: chatModel,
          messages
        });
        assistantContent =
          second.choices[0]?.message?.content ??
          "I found some information, but could not format a response.";
      } else {
        assistantContent =
          assistantMessage?.content ??
          "I am not sure yet. Try asking about a product, order, or store policy.";
      }
    }

    const now = new Date().toISOString();
    const userMessage: StoredChatMessage = {
      role: "user",
      content: body.message,
      timestamp: now
    };
    const assistantMessage: StoredChatMessage = {
      role: "assistant",
      content: assistantContent,
      timestamp: now
    };

    if (chatSession) {
      await prisma.chatSession.update({
        where: { id: chatSession.id },
        data: {
          messages: [...memory, userMessage, assistantMessage]
        }
      });
    }

    return NextResponse.json({
      sessionId: chatSession?.id ?? null,
      message: assistantMessage
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Message is required." },
        { status: 400 }
      );
    }

    console.error(error);
    return NextResponse.json(
      { error: "Unable to answer right now." },
      { status: 500 }
    );
  }
}
