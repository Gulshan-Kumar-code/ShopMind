export type ProductSummary = {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  stock: number;
  images: string[];
  rating: number;
  score?: number;
};

export type CartLine = {
  id: string;
  quantity: number;
  product: ProductSummary;
};

export type ChatRole = "user" | "assistant";

export type StoredChatMessage = {
  role: ChatRole;
  content: string;
  timestamp: string;
};

export type ChatResponse = {
  sessionId: string | null;
  message: StoredChatMessage;
};
