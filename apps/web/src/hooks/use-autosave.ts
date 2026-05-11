"use client";

import { useCallback, useEffect, useRef } from "react";
import axios from "axios";

/**
 * 30초마다 자동저장 + LocalStorage 임시저장 훅
 */
export function useAutosave(
  projectId: string,
  contentId: string | null,
  getContent: () => string,
  intervalMs = 30_000
) {
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const lastSavedRef = useRef<string>("");

  const saveToLocal = useCallback(
    (html: string) => {
      try {
        localStorage.setItem(
          `kexport:draft:${projectId}`,
          JSON.stringify({ html, savedAt: Date.now() })
        );
      } catch {}
    },
    [projectId]
  );

  const saveToServer = useCallback(
    async (html: string) => {
      if (!contentId || html === lastSavedRef.current) return;
      try {
        await axios.patch(
          `/api/v1/projects/${projectId}/generate/contents/${contentId}`,
          { html }
        );
        lastSavedRef.current = html;
        console.log("💾 자동저장 완료");
      } catch (err) {
        console.warn("⚠️ 자동저장 실패, 로컬에 저장됨");
        saveToLocal(html);
      }
    },
    [projectId, contentId, saveToLocal]
  );

  const restoreFromLocal = useCallback((): string | null => {
    try {
      const raw = localStorage.getItem(`kexport:draft:${projectId}`);
      if (!raw) return null;
      const { html, savedAt } = JSON.parse(raw);
      // 24시간 이내 데이터만 복원
      if (Date.now() - savedAt > 86_400_000) return null;
      return html;
    } catch {
      return null;
    }
  }, [projectId]);

  // 자동저장 타이머
  useEffect(() => {
    timerRef.current = setInterval(() => {
      const html = getContent();
      saveToLocal(html);
      saveToServer(html);
    }, intervalMs);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [getContent, saveToLocal, saveToServer, intervalMs]);

  return { saveToServer, saveToLocal, restoreFromLocal };
}
