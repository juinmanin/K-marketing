"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronLeft,
  ClipboardCheck,
  FileText,
  FolderKanban,
  Globe,
  HelpCircle,
  LayoutDashboard,
  Settings,
  Share2,
  Sparkles,
  Truck,
} from "lucide-react";
import { useState } from "react";
import { clsx } from "clsx";

const navigation = [
  {
    name: "운영 허브",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "프로젝트",
    href: "/projects",
    icon: FolderKanban,
  },
  {
    name: "결과물",
    href: "/outputs",
    icon: ClipboardCheck,
  },
  {
    name: "SNS 플래너",
    href: "/social-planner",
    icon: Share2,
  },
  {
    name: "무역 서류",
    href: "/trade-documents",
    icon: FileText,
  },
  {
    name: "수출 운영",
    href: "/export-operations",
    icon: Truck,
  },
  {
    name: "설정",
    href: "/settings",
    icon: Settings,
  },
  {
    name: "도움말",
    href: "/help",
    icon: HelpCircle,
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={clsx(
        "fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-white/[0.06] bg-surface-50/80 backdrop-blur-xl transition-all duration-300",
        collapsed ? "w-[72px]" : "w-[260px]"
      )}
    >
      <div className="flex h-16 items-center gap-3 border-b border-white/[0.06] px-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl gradient-bg shadow-glow">
          <Globe className="h-5 w-5 text-white" />
        </div>
        {!collapsed && (
          <div className="animate-fade-in">
            <h1 className="text-lg font-bold tracking-tight">
              <span className="gradient-text">KExport</span>
            </h1>
            <p className="text-[10px] font-medium text-gray-500">
              AI 수출 토탈 서비스
            </p>
          </div>
        )}
      </div>

      <div className="p-3">
        <Link
          href="/project/new/input"
          className={clsx(
            "flex items-center gap-2 rounded-xl gradient-bg px-4 py-2.5 text-sm font-semibold text-white shadow-glow transition-all hover:shadow-glow-lg hover:brightness-110",
            collapsed && "justify-center px-0"
          )}
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          {!collapsed && <span>새 수출 프로젝트</span>}
        </Link>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {navigation.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href === "/projects" && pathname.startsWith("/project/"));

          return (
            <Link
              key={item.name}
              href={item.href}
              title={collapsed ? item.name : undefined}
              className={clsx(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-brand-500/10 text-brand-400 shadow-sm"
                  : "text-gray-400 hover:bg-white/[0.04] hover:text-gray-200",
                collapsed && "justify-center px-0"
              )}
            >
              <item.icon
                className={clsx(
                  "h-[18px] w-[18px] shrink-0 transition-colors",
                  isActive
                    ? "text-brand-400"
                    : "text-gray-500 group-hover:text-gray-300"
                )}
              />
              {!collapsed && <span>{item.name}</span>}
              {isActive && !collapsed && (
                <div className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-400" />
              )}
            </Link>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="m-3 rounded-xl border border-white/[0.06] bg-surface-100/50 p-3">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-emerald-400 status-dot" />
            <span className="text-xs font-medium text-gray-400">
              통합 운영 모드
            </span>
          </div>
          <p className="mt-1.5 text-[11px] leading-5 text-gray-500">
            콘텐츠, SNS, 서류, 운영 체크를 한 프로젝트 안에서 이어갑니다.
          </p>
        </div>
      )}

      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex h-12 items-center justify-center border-t border-white/[0.06] text-gray-500 transition-colors hover:bg-white/[0.04] hover:text-gray-300"
      >
        <ChevronLeft
          className={clsx(
            "h-4 w-4 transition-transform duration-300",
            collapsed && "rotate-180"
          )}
        />
      </button>
    </aside>
  );
}
