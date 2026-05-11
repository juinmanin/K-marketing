"use client";

import { getProjectInput } from "@/lib/project-workspace";
import { DEFAULT_SETTINGS, getKexportSettings, type KexportSettings } from "@/lib/settings";

export type SocialDraft = {
  hook: string;
  caption: string;
  hashtags: string;
  visualPrompt: string;
  schedule: string;
  koreanHook?: string;
  koreanCaption?: string;
  koreanVisualPrompt?: string;
  contentLanguage?: string;
  shortformScenes?: string;
  shortformStructure?: string;
  shortformSceneCount?: number;
};

export type TradeDocument = {
  title: string;
  purpose: string;
  body: string;
  checklist: string[];
};

export type OperationItem = {
  title: string;
  owner: string;
  status: "todo" | "doing" | "done";
  due: string;
  memo: string;
};

export type ResultProjectOption = {
  id: string;
  name: string;
  meta: string;
};

export const DEFAULT_RESULT_PROJECT_ID = "new";

const ACTIVE_PROJECT_KEY = "kexport:active-output-project:v1";
const LEGACY_SOCIAL_KEY = "kexport:social-planner:drafts:v1";
const LEGACY_TRADE_KEY = "kexport:trade-documents:drafts:v1";
const LEGACY_OPERATIONS_KEY = "kexport:export-operations:board:v1";

const PROJECT_KEY_PATTERN =
  /^kexport:project:(.+):(inputs|generated-html|generated-layout-json|korean-draft-html|social-drafts|trade-documents|export-operations)$/;

export const resultStorageKeys = {
  social: (projectId: string) => `kexport:project:${projectId}:social-drafts`,
  trade: (projectId: string) => `kexport:project:${projectId}:trade-documents`,
  operations: (projectId: string) => `kexport:project:${projectId}:export-operations`,
};

function safeJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function storage() {
  return typeof window === "undefined" ? null : window.localStorage;
}

export function getActiveResultProjectId(fallback = DEFAULT_RESULT_PROJECT_ID) {
  const store = storage();
  return store?.getItem(ACTIVE_PROJECT_KEY) || fallback;
}

export function setActiveResultProjectId(projectId: string) {
  storage()?.setItem(ACTIVE_PROJECT_KEY, projectId || DEFAULT_RESULT_PROJECT_ID);
}

export function listResultProjectIds() {
  const store = storage();
  if (!store) return [DEFAULT_RESULT_PROJECT_ID];

  const ids = new Set<string>();
  ids.add(DEFAULT_RESULT_PROJECT_ID);

  for (let index = 0; index < store.length; index += 1) {
    const key = store.key(index) || "";
    const match = key.match(PROJECT_KEY_PATTERN);
    if (match?.[1]) ids.add(match[1]);
  }

  if (
    store.getItem(LEGACY_SOCIAL_KEY) ||
    store.getItem(LEGACY_TRADE_KEY) ||
    store.getItem(LEGACY_OPERATIONS_KEY)
  ) {
    ids.add(DEFAULT_RESULT_PROJECT_ID);
  }

  return Array.from(ids);
}

export function getResultProjectOptions(settings?: KexportSettings): ResultProjectOption[] {
  const currentSettings = settings || getKexportSettings?.() || DEFAULT_SETTINGS;
  return listResultProjectIds().map((id) => {
    const input = getProjectInput(id, currentSettings);
    const product = input.brief.productName.trim();
    const market = input.brief.targetMarket || currentSettings.projectDefaults.countryName;
    const category =
      input.brief.productCategory ||
      currentSettings.projectDefaults.subcategories[0] ||
      currentSettings.projectDefaults.categoryName;

    return {
      id,
      name: product || (id === DEFAULT_RESULT_PROJECT_ID ? "현재 새 프로젝트" : id),
      meta: [market, category].filter(Boolean).join(" · "),
    };
  });
}

export function readProjectSocialDrafts(projectId: string) {
  const store = storage();
  if (!store) return {};
  return safeJson<Record<string, SocialDraft>>(
    store.getItem(resultStorageKeys.social(projectId)) ||
      (projectId === DEFAULT_RESULT_PROJECT_ID ? store.getItem(LEGACY_SOCIAL_KEY) : null),
    {}
  );
}

export function saveProjectSocialDrafts(projectId: string, drafts: Record<string, SocialDraft>) {
  storage()?.setItem(resultStorageKeys.social(projectId), JSON.stringify(drafts));
}

export function readProjectTradeDocuments(projectId: string) {
  const store = storage();
  if (!store) return [];
  return safeJson<TradeDocument[]>(
    store.getItem(resultStorageKeys.trade(projectId)) ||
      (projectId === DEFAULT_RESULT_PROJECT_ID ? store.getItem(LEGACY_TRADE_KEY) : null),
    []
  );
}

export function saveProjectTradeDocuments(projectId: string, documents: TradeDocument[]) {
  storage()?.setItem(resultStorageKeys.trade(projectId), JSON.stringify(documents));
}

export function readProjectOperations(projectId: string) {
  const store = storage();
  if (!store) return [];
  return safeJson<OperationItem[]>(
    store.getItem(resultStorageKeys.operations(projectId)) ||
      (projectId === DEFAULT_RESULT_PROJECT_ID ? store.getItem(LEGACY_OPERATIONS_KEY) : null),
    []
  );
}

export function saveProjectOperations(projectId: string, items: OperationItem[]) {
  storage()?.setItem(resultStorageKeys.operations(projectId), JSON.stringify(items));
}
