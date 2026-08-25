"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";

import { ChatPanel } from "@/components/ChatPanel";
import { Button } from "@/components/ui/button";

export function ChatButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {open ? <ChatPanel onClose={() => setOpen(false)} /> : null}
      <Button
        aria-label="Open ShopMind chat"
        className="fixed bottom-6 right-4 z-50 h-14 w-14 rounded-full shadow-soft sm:right-6"
        size="icon"
        onClick={() => setOpen((current) => !current)}
      >
        <MessageCircle className="h-6 w-6" />
      </Button>
    </>
  );
}
