import type { StoredChatMessage } from "@/types";
import { cn } from "@/utils/helpers";

export function ChatMessage({ message }: { message: StoredChatMessage }) {
  const isUser = message.role === "user";

  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[82%] rounded-lg px-3 py-2 text-sm leading-6",
          isUser
            ? "bg-primary text-primary-foreground"
            : "border bg-muted text-foreground"
        )}
      >
        {message.content}
      </div>
    </div>
  );
}
