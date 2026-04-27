// @kexport/lib - 공통 유틸리티 & 타입 정의

// ─── Types ──────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ─── Utilities ──────────────────────────────────────────────

export function formatKoreanDate(date: Date): string {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

export function isValidCuid(id: string): boolean {
  return /^c[a-z0-9]{24}$/.test(id);
}

// ─── Re-exports ─────────────────────────────────────────────

export { apiClient } from "./api-client";
export { useProjectStore } from "./stores/project-store";
export type { Project } from "./stores/project-store";
