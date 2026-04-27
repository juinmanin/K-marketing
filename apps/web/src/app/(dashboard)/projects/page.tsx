import Link from "next/link";
import {
  ArrowUpRight,
  Clock,
  Package,
  Plus,
  Sparkles,
  TrendingUp,
} from "lucide-react";

const projects = [
  {
    id: "proj_001",
    name: "프리미엄 김치 세트",
    country: "미국",
    category: "식품",
    status: "완료",
    updatedAt: "2026-04-18",
    progress: 100,
  },
  {
    id: "proj_002",
    name: "제주 감귤 화장품",
    country: "일본",
    category: "화장품",
    status: "완료 대기",
    updatedAt: "2026-04-19",
    progress: 80,
  },
  {
    id: "proj_003",
    name: "스마트 공기청정기",
    country: "베트남",
    category: "전자제품",
    status: "생성 중",
    updatedAt: "2026-04-20",
    progress: 45,
  },
  {
    id: "proj_004",
    name: "한방 헤어케어 세트",
    country: "태국",
    category: "뷰티",
    status: "초안",
    updatedAt: "2026-04-21",
    progress: 10,
  },
];

export default function ProjectsPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            프로젝트
          </h1>
          <p className="mt-1 text-gray-400">
            수출 콘텐츠 생성 프로젝트를 확인하고 이어서 작업합니다.
          </p>
        </div>
        <Link
          href="/project/new/input"
          className="inline-flex items-center gap-2 rounded-xl gradient-bg px-5 py-2.5 text-sm font-semibold text-white shadow-glow transition-all hover:shadow-glow-lg hover:brightness-110"
        >
          <Plus className="h-4 w-4" />
          새 프로젝트
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {projects.map((project) => (
          <Link
            key={project.id}
            href={`/project/${project.id}/input`}
            className="glass-card hover-lift group block p-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-brand-400">
                  <Package className="h-3.5 w-3.5" />
                  {project.country} · {project.category}
                </div>
                <h2 className="mt-2 text-base font-semibold text-white group-hover:text-brand-300">
                  {project.name}
                </h2>
              </div>
              <span className="rounded-full border border-white/[0.08] bg-surface-100/50 px-2.5 py-1 text-xs font-medium text-gray-300">
                {project.status}
              </span>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500">진행률</span>
                <span className="font-medium text-gray-300">
                  {project.progress}%
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-300">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-400"
                  style={{ width: `${project.progress}%` }}
                />
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                <Clock className="h-3 w-3" />
                {project.updatedAt}
              </div>
              <ArrowUpRight className="h-4 w-4 text-gray-500 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-400" />
            </div>
          </Link>
        ))}
      </div>

      <Link
        href="/project/new/input"
        className="glass-card group flex items-center gap-4 p-5 transition-all hover:border-brand-500/30 hover:bg-brand-500/[0.03]"
      >
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-500/10 text-brand-400">
          <Sparkles className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-white group-hover:text-brand-300">
            AI 콘텐츠 생성 시작
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            새 프로젝트 업로드 화면으로 이동합니다.
          </p>
        </div>
        <TrendingUp className="h-4 w-4 text-gray-500 group-hover:text-brand-400" />
      </Link>
    </div>
  );
}
