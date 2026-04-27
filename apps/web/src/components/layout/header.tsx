"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Search, User } from "lucide-react";
import {
  DEFAULT_SETTINGS,
  getKexportSettings,
  type KexportSettings,
} from "@/lib/settings";

export function Header() {
  const [settings, setSettings] = useState<KexportSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    const refresh = () => setSettings(getKexportSettings());
    refresh();
    window.addEventListener("kexport:settings-updated", refresh);
    window.addEventListener("storage", refresh);

    return () => {
      window.removeEventListener("kexport:settings-updated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/[0.06] bg-surface-0/80 px-6 backdrop-blur-xl">
      <div className="relative max-w-md flex-1">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
        <input
          type="text"
          placeholder="프로젝트 검색..."
          className="w-full rounded-xl border border-white/[0.06] bg-surface-100/50 py-2 pl-10 pr-4 text-sm text-gray-300 placeholder-gray-500 outline-none transition-all focus:border-brand-500/40 focus:ring-1 focus:ring-brand-500/20"
        />
        <kbd className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-white/[0.08] bg-surface-200/50 px-1.5 py-0.5 text-[10px] text-gray-500">
          Ctrl K
        </kbd>
      </div>

      <div className="flex items-center gap-2">
        <Link
          href="/help"
          className="relative rounded-xl p-2.5 text-gray-400 transition-colors hover:bg-white/[0.04] hover:text-gray-200"
        >
          <Bell className="h-[18px] w-[18px]" />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-brand-500 ring-2 ring-surface-0" />
        </Link>

        <Link
          href="/settings"
          className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-white/[0.04]"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-purple-500">
            <User className="h-4 w-4 text-white" />
          </div>
          <div className="text-left">
            <p className="text-sm font-medium text-gray-200">
              {settings.profile.name}
            </p>
            <p className="text-[11px] text-gray-500">
              {settings.profile.email}
            </p>
          </div>
        </Link>
      </div>
    </header>
  );
}
