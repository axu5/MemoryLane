"use client";

import { LogOut } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { authClient } from "@/src/auth/client";
import { cn } from "@/lib/utils";

/** Profile-picture button (top-right) with a name/email + sign-out menu. */
export function AccountButton({ className }: { className?: string }) {
  const { data } = authClient.useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const user = data?.user;
  const initials = (user?.name ?? user?.email ?? "?").trim().charAt(0).toUpperCase();

  async function signOut() {
    await authClient.signOut();
    router.replace("/");
    router.refresh();
  }

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Account menu"
        className="grid size-11 place-items-center overflow-hidden rounded-full border border-border bg-card shadow-card"
      >
        {user?.image ? (
          <Image src={user.image} alt={user.name ?? "Profile"} width={44} height={44} className="size-full object-cover" />
        ) : (
          <span className="font-display text-lg font-black text-forest">{initials}</span>
        )}
      </button>

      {open ? (
        <div className="absolute right-0 z-30 mt-2 w-56 rounded-2xl border border-border bg-card p-3 shadow-card">
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-sage">
              {user?.image ? (
                <Image src={user.image} alt="" width={40} height={40} className="size-full object-cover" />
              ) : (
                <span className="font-black text-forest">{initials}</span>
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-black text-forest">{user?.name ?? "Signed in"}</p>
              <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="mt-3 flex w-full items-center gap-2 rounded-xl bg-sage px-3 py-2 text-sm font-black text-forest hover:bg-sage/70"
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}
