"use client";

import { useState } from "react";
import { Sparkles, Check, RotateCcw } from "lucide-react";
import { clsx } from "clsx";

interface HeadlineVariantsProps {
  variants: string[];
  selected: number;
  onSelect: (index: number) => void;
  onRegenerate?: () => void;
}

/**
 * AI가 생성한 헤드라인 3개 버전을 토글하는 패널
 */
export function HeadlineVariants({
  variants,
  selected,
  onSelect,
  onRegenerate,
}: HeadlineVariantsProps) {
  return (
    <div className="glass-card p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-brand-400" />
          <h3 className="text-sm font-semibold text-white">
            헤드라인 변형
          </h3>
        </div>
        {onRegenerate && (
          <button
            onClick={onRegenerate}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-gray-400 transition-colors hover:bg-white/[0.06] hover:text-gray-200"
          >
            <RotateCcw className="h-3 w-3" />
            재생성
          </button>
        )}
      </div>

      <div className="space-y-2">
        {variants.map((variant, i) => (
          <button
            key={i}
            onClick={() => onSelect(i)}
            className={clsx(
              "w-full rounded-xl border p-3 text-left text-sm transition-all",
              selected === i
                ? "border-brand-500/40 bg-brand-500/10 text-white"
                : "border-white/[0.06] bg-surface-100/30 text-gray-400 hover:border-white/[0.12] hover:text-gray-200"
            )}
          >
            <div className="flex items-start gap-2">
              <div
                className={clsx(
                  "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                  selected === i
                    ? "border-brand-500 bg-brand-500"
                    : "border-gray-600"
                )}
              >
                {selected === i && (
                  <Check className="h-3 w-3 text-white" />
                )}
              </div>
              <span className="leading-relaxed">{variant}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
