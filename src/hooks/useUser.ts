"use client";

import { useSession } from "next-auth/react";

export function useUser() {
  const { data: session, status } = useSession();

  return {
    user: session?.user ?? null,
    isAdmin: session?.user?.role === "ADMIN",
    loading: status === "loading",
    authenticated: status === "authenticated"
  };
}
