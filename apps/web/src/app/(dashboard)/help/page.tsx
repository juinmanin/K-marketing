import Link from "next/link";
import { ArrowRight, FileQuestion, LifeBuoy, Sparkles } from "lucide-react";

const helpItems = [
  {
    title: "프로젝트 시작",
    desc: "제품 이미지, 인증서, 성분표를 올리고 AI 생성 단계로 이동합니다.",
    href: "/project/new/input",
    icon: Sparkles,
  },
  {
    title: "최근 프로젝트",
    desc: "현재 생성된 샘플 프로젝트와 진행 상태를 확인합니다.",
    href: "/projects",
    icon: FileQuestion,
  },
  {
    title: "설정 확인",
    desc: "대상 국가, 알림, 계정 표시 정보를 확인합니다.",
    href: "/settings",
    icon: LifeBuoy,
  },
];

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">도움말</h1>
        <p className="mt-1 text-gray-400">
          KExport의 주요 흐름을 빠르게 확인하고 필요한 화면으로 이동합니다.
        </p>
      </div>

      <div className="space-y-3">
        {helpItems.map((item) => (
          <Link
            key={item.title}
            href={item.href}
            className="glass-card group flex items-center gap-4 p-5 transition-all hover:border-brand-500/30 hover:bg-brand-500/[0.03]"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-500/10 text-brand-400">
              <item.icon className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold text-white group-hover:text-brand-300">
                {item.title}
              </h2>
              <p className="mt-1 text-sm text-gray-500">{item.desc}</p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-gray-500 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-400" />
          </Link>
        ))}
      </div>
    </div>
  );
}
