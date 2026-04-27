"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import {
  Instagram, Facebook, Twitter, Linkedin, Youtube, Download,
  Hash, Image as ImageIcon, Sparkles, PackageCheck, Loader2,
} from "lucide-react";
import { clsx } from "clsx";

// ─── Platform Config ────────────────────────────────────────

const PLATFORMS = [
  { id: "instagram", label: "Instagram", icon: Instagram, color: "from-pink-500 to-purple-500", ratio: "1:1", size: "1080×1080" },
  { id: "facebook", label: "Facebook", icon: Facebook, color: "from-blue-600 to-blue-400", ratio: "16:9", size: "1200×630" },
  { id: "threads", label: "Threads", icon: Hash, color: "from-gray-600 to-gray-400", ratio: "1:1", size: "1080×1080" },
  { id: "twitter", label: "X (Twitter)", icon: Twitter, color: "from-sky-500 to-cyan-400", ratio: "16:9", size: "1200×675" },
  { id: "youtube", label: "YouTube Shorts", icon: Youtube, color: "from-red-600 to-red-400", ratio: "9:16", size: "1080×1920" },
  { id: "linkedin", label: "LinkedIn", icon: Linkedin, color: "from-blue-700 to-blue-500", ratio: "1.91:1", size: "1200×627" },
  { id: "tiktok", label: "TikTok", icon: Sparkles, color: "from-pink-500 to-cyan-400", ratio: "9:16", size: "1080×1920" },
];

const MOCK_SNS: Record<string, { caption: string; hashtags: string[]; imageUrl: string | null }> = {
  instagram: {
    caption: "✨ 한국 프리미엄 김치 세트가 미국에 상륙! 🇰🇷→🇺🇸\n\n14일 저온 숙성으로 완성된 전통 김치의 맛을 경험하세요.\n\n🌿 100% 자연 재료\n🏅 FDA 등록 · HACCP 인증\n📦 배추김치 + 깍두기 + 파김치 세트",
    hashtags: ["#koreanfood", "#kimchi", "#kfood", "#fermented", "#healthy", "#probiotic", "#korean", "#foodie", "#premium", "#authentic", "#traditionalfood", "#madeinkroea", "#kbeauty", "#asianfood", "#superfood"],
    imageUrl: null,
  },
  facebook: {
    caption: "🌶️ Introducing our Premium Korean Kimchi Set!\n\nAuthentically crafted using traditional Korean fermentation methods. Each batch is carefully aged for 14 days to achieve the perfect balance of flavors.\n\n✅ FDA Registered\n✅ HACCP Certified\n✅ All Natural Ingredients\n\nOrder now and taste the difference!",
    hashtags: ["#KoreanFood", "#Kimchi", "#PremiumFood", "#HealthyEating", "#Fermented"],
    imageUrl: null,
  },
  twitter: {
    caption: "🌶️ Premium Korean Kimchi Set now available! Naturally fermented for 14 days with authentic ingredients. FDA registered & HACCP certified. Taste Korea! 🇰🇷",
    hashtags: ["#Kimchi", "#KoreanFood", "#KFood"],
    imageUrl: null,
  },
};

// ─── Page Component ─────────────────────────────────────────

export default function ExportPage() {
  const params = useParams();
  const [activePlatform, setActivePlatform] = useState("instagram");
  const [generating, setGenerating] = useState(false);
  const [editedCaptions, setEditedCaptions] = useState<Record<string, string>>({});
  const [selectedHashtags, setSelectedHashtags] = useState<Record<string, Set<string>>>({});

  const platform = PLATFORMS.find((p) => p.id === activePlatform)!;
  const snsData = MOCK_SNS[activePlatform] || MOCK_SNS.instagram;
  const caption = editedCaptions[activePlatform] ?? snsData.caption;
  const hashtags = selectedHashtags[activePlatform] ?? new Set(snsData.hashtags);

  const toggleHashtag = (tag: string) => {
    const current = new Set(selectedHashtags[activePlatform] ?? snsData.hashtags);
    if (current.has(tag)) current.delete(tag);
    else current.add(tag);
    setSelectedHashtags((prev) => ({ ...prev, [activePlatform]: current }));
  };

  const handleBulkGenerate = async () => {
    setGenerating(true);
    // TODO: POST /api/v1/projects/:id/sns/generate
    await new Promise((r) => setTimeout(r, 2000));
    setGenerating(false);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ─── Platform Tabs ────────────────────────────────── */}
      <div className="flex flex-wrap gap-2">
        {PLATFORMS.map((p) => (
          <button
            key={p.id}
            onClick={() => setActivePlatform(p.id)}
            className={clsx(
              "flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all",
              activePlatform === p.id
                ? "glass-card border-brand-500/30 text-white shadow-glow"
                : "border border-white/[0.06] bg-surface-100/30 text-gray-400 hover:bg-surface-200/30 hover:text-gray-200"
            )}
          >
            <p.icon className="h-4 w-4" />
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* ─── Preview Card ──────────────────────────────── */}
        <div className="glass-card overflow-hidden">
          <div className={clsx("flex items-center gap-2 px-4 py-3 bg-gradient-to-r", platform.color)}>
            <platform.icon className="h-5 w-5 text-white" />
            <span className="text-sm font-semibold text-white">{platform.label} 미리보기</span>
            <span className="ml-auto rounded-full bg-white/20 px-2 py-0.5 text-[10px] text-white">
              {platform.size} ({platform.ratio})
            </span>
          </div>

          {/* Mock image area */}
          <div className="relative bg-surface-200/50 flex items-center justify-center"
            style={{ aspectRatio: platform.ratio.replace(":", "/"), maxHeight: "400px" }}
          >
            <div className="text-center">
              <ImageIcon className="mx-auto h-12 w-12 text-gray-600" />
              <p className="mt-2 text-sm text-gray-500">이미지를 드래그하거나 클릭</p>
              <p className="text-xs text-gray-600">{platform.size}px 권장</p>
            </div>
          </div>

          {/* Caption preview */}
          <div className="p-4">
            <p className="whitespace-pre-line text-sm text-gray-300 leading-relaxed">
              {caption}
            </p>
            <div className="mt-3 flex flex-wrap gap-1">
              {Array.from(hashtags).map((tag) => (
                <span key={tag} className="text-xs text-brand-400">{tag}</span>
              ))}
            </div>
          </div>
        </div>

        {/* ─── Edit Panel ────────────────────────────────── */}
        <div className="space-y-4">
          {/* Caption Editor */}
          <div className="glass-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">캡션 편집</h3>
            <textarea
              value={caption}
              onChange={(e) =>
                setEditedCaptions((prev) => ({ ...prev, [activePlatform]: e.target.value }))
              }
              rows={8}
              className="w-full resize-none rounded-xl border border-white/[0.06] bg-surface-100/50 p-3 text-sm text-gray-300 placeholder-gray-600 outline-none focus:border-brand-500/40 focus:ring-1 focus:ring-brand-500/20"
            />
            <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
              <span>{caption.length}자</span>
              <button className="flex items-center gap-1 text-brand-400 hover:text-brand-300">
                <Sparkles className="h-3 w-3" />
                AI 재작성
              </button>
            </div>
          </div>

          {/* Hashtag Suggestor */}
          <div className="glass-card p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Hash className="h-4 w-4 text-emerald-400" />
                해시태그
              </h3>
              <span className="text-xs text-gray-500">{hashtags.size}개 선택</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {snsData.hashtags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => toggleHashtag(tag)}
                  className={clsx(
                    "rounded-full border px-2.5 py-1 text-xs font-medium transition-all",
                    hashtags.has(tag)
                      ? "border-brand-500/30 bg-brand-500/15 text-brand-400"
                      : "border-white/[0.08] bg-surface-200/30 text-gray-500 hover:border-white/[0.15] hover:text-gray-300"
                  )}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Bulk Actions */}
          <div className="flex gap-3">
            <button
              onClick={handleBulkGenerate}
              disabled={generating}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl gradient-bg px-4 py-3 text-sm font-semibold text-white shadow-glow hover:shadow-glow-lg hover:brightness-110 disabled:opacity-50"
            >
              {generating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <PackageCheck className="h-4 w-4" />
              )}
              {generating ? "생성 중..." : "전체 플랫폼 일괄 생성"}
            </button>
            <button className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-surface-100/50 px-4 py-3 text-sm font-medium text-gray-300 hover:bg-surface-200/50 hover:text-white">
              <Download className="h-4 w-4" />
              ZIP
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
