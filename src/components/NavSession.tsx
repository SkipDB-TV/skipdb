"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSession, signOut } from "next-auth/react";
import type { Session } from "next-auth";

// The nav lives in the root layout. Reading the session on the server there
// (`auth()`) made every page dynamic — even /terms — so each visit and each
// link prefetch ran a Vercel function. Fetching it once in the browser keeps
// static pages static. One shared request per page load for both components.
let sessionPromise: Promise<Session | null> | null = null;

function useNavSession(): { session: Session | null; loaded: boolean } {
  const [state, setState] = useState<{ session: Session | null; loaded: boolean }>({
    session: null,
    loaded: false,
  });
  useEffect(() => {
    let active = true;
    sessionPromise ??= getSession().catch(() => null);
    sessionPromise.then((session) => {
      if (active) setState({ session, loaded: true });
    });
    return () => {
      active = false;
    };
  }, []);
  return state;
}

export function StaffNavLinks() {
  const { session } = useNavSession();
  const role = session?.user?.role;
  if (role !== "admin" && role !== "moderator") return null;
  return (
    <>
      <Link href="/admin" className="text-skip hover:text-skip-bright">
        Review
      </Link>
      <Link href="/admin/users" className="text-skip hover:text-skip-bright">
        Users
      </Link>
    </>
  );
}

export function NavAccount() {
  const { session, loaded } = useNavSession();
  const user = session?.user;

  // Reserve the space while loading so the header doesn't jump.
  if (!loaded) return <span className="inline-block w-20" aria-hidden />;

  if (!user) {
    return (
      <Link href="/auth/signin" className="btn-primary" prefetch={false}>
        Sign in
      </Link>
    );
  }
  return (
    <>
      <Link href="/account" className="text-sm text-slate-300 hover:text-white">
        {user.name ?? "Account"}
      </Link>
      <button
        className="btn-ghost"
        type="button"
        onClick={() => signOut({ redirectTo: "/" })}
      >
        Sign out
      </button>
    </>
  );
}
