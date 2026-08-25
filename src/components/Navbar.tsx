"use client";

import Link from "next/link";
import { LogOut, ShieldCheck, User } from "lucide-react";
import { signOut, useSession } from "next-auth/react";

import { CartIcon } from "@/components/CartIcon";
import { Button } from "@/components/ui/button";

export function Navbar() {
  const { data: session, status } = useSession();
  const authenticated = status === "authenticated";
  const isAdmin = session?.user?.role === "ADMIN";

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="container flex min-h-16 flex-wrap items-center justify-between gap-3 py-3">
        <Link href="/" className="text-xl font-bold tracking-normal text-primary">
          ShopMind
        </Link>
        <nav className="flex flex-wrap items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/">Products</Link>
          </Button>
          {authenticated ? (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/account">
                  <User className="h-4 w-4" />
                  Account
                </Link>
              </Button>
              {isAdmin ? (
                <Button asChild variant="ghost" size="sm">
                  <Link href="/admin">
                    <ShieldCheck className="h-4 w-4" />
                    Admin
                  </Link>
                </Button>
              ) : null}
              <CartIcon />
              <Button
                size="icon"
                variant="ghost"
                aria-label="Sign out"
                onClick={() => void signOut({ callbackUrl: "/" })}
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/auth/signin">Sign in</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/auth/signup">Create account</Link>
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
