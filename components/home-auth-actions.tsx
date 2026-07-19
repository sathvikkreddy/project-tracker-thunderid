"use client";

import { SignedIn, SignedOut, SignInButton, UserDropdown } from "@thunderid/nextjs";
import { LockKeyhole } from "lucide-react";
import Link from "next/link";

export function HomeAuthActions() {
  return (
    <>
      <SignedOut>
        <SignInButton className="inline-flex items-center gap-2 rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white shadow-panel">
          <LockKeyhole size={17} />
          Sign in with ThunderID
        </SignInButton>
      </SignedOut>
      <SignedIn>
        <Link
          className="inline-flex items-center gap-2 rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white shadow-panel"
          href="/dashboard"
        >
          <LockKeyhole size={17} />
          Open dashboard
        </Link>
        <UserDropdown
          renderTrigger={({ user, signOut }) => (
            <button
              className="inline-flex items-center gap-2 rounded-md border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink shadow-panel"
              onClick={signOut}
              type="button"
            >
              {user?.name ?? user?.username ?? "Signed in"} · Sign out
            </button>
          )}
        />
      </SignedIn>
    </>
  );
}
