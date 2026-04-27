/**
 * Bull Queue 이름 상수
 * 모든 큐 이름을 한 곳에서 관리합니다.
 */
export const QUEUE_NAMES = {
  FILE_PARSE: "file:parse",
  CRAWLER_RUN: "crawler:run",
  AI_GENERATE: "ai:generate",
  SNS_PACKAGE: "sns:package",
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];
