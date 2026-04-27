import Queue from "bull";
import Redis from "ioredis";
import { PrismaClient } from "@prisma/client";
import { buildPrompt } from "./prompt-builder";
import { callLLM } from "./llm-client";
import { getLocalizationRules } from "./localization";
import { checkProhibitedContent } from "./quality-filter";

const prisma = new PrismaClient();
const redis = new Redis({
  host: process.env.REDIS_HOST || "localhost",
  port: parseInt(process.env.REDIS_PORT || "6379", 10),
});

export async function createWorker() {
  const queue = new Queue("ai:generate", {
    redis: {
      host: process.env.REDIS_HOST || "localhost",
      port: parseInt(process.env.REDIS_PORT || "6379", 10),
    },
  });

  queue.process("generate-content", async (job) => {
    const { projectId } = job.data;
    console.log(`📝 Processing job ${job.id} for project ${projectId}`);

    try {
      // ─── Step 1: 프로젝트 & 파싱 데이터 로드 ──────────────
      await job.progress(10);
      await publishProgress(projectId, "analyze", 100);

      const project = await prisma.project.findUnique({
        where: { id: projectId },
        include: { files: true },
      });

      if (!project) throw new Error(`Project ${projectId} not found`);

      const parsedData = project.files
        .filter((f) => f.parsed)
        .map((f) => f.parsed);

      // ─── Step 2: 현지화 규칙 가져오기 ──────────────────────
      await job.progress(25);
      await publishProgress(projectId, "localize", 100);

      const rules = getLocalizationRules(project.country, project.categoryId);

      // ─── Step 3: 프롬프트 구성 & LLM 호출 ─────────────────
      await job.progress(40);
      await publishProgress(projectId, "content", 30);

      const prompt = buildPrompt({
        productData: parsedData,
        country: project.country,
        category: project.categoryId,
        rules,
      });

      const html = await callLLM(prompt);

      await job.progress(70);
      await publishProgress(projectId, "content", 100);

      // ─── Step 4: 품질 필터 ────────────────────────────────
      await job.progress(80);
      await publishProgress(projectId, "images", 50);

      const qualityResult = checkProhibitedContent(html, project.country);
      if (!qualityResult.passed) {
        console.warn(`⚠️ Quality filter warnings: ${qualityResult.warnings.join(", ")}`);
      }

      // ─── Step 5: 결과 저장 ────────────────────────────────
      await job.progress(90);
      await publishProgress(projectId, "images", 100);

      const latestVersion = await prisma.generatedContent.findFirst({
        where: { projectId },
        orderBy: { version: "desc" },
      });

      const content = await prisma.generatedContent.create({
        data: {
          projectId,
          version: (latestVersion?.version || 0) + 1,
          html,
          metadata: {
            country: project.country,
            category: project.categoryId,
            generatedAt: new Date().toISOString(),
            qualityWarnings: qualityResult.warnings,
          },
        },
      });

      // 프로젝트 상태 업데이트
      await prisma.project.update({
        where: { id: projectId },
        data: { status: "READY" },
      });

      await job.progress(100);
      await publishProgress(projectId, "complete", 100);

      console.log(`✅ Job ${job.id} completed. Content ID: ${content.id}`);
      return { contentId: content.id, version: content.version };

    } catch (error) {
      console.error(`❌ Job ${job.id} failed:`, error);

      await prisma.project.update({
        where: { id: projectId },
        data: { status: "DRAFT" },
      });

      throw error;
    }
  });

  return queue;
}

/**
 * Redis Pub/Sub로 진행 상태를 프론트엔드에 스트리밍
 */
async function publishProgress(
  projectId: string,
  step: string,
  progress: number
) {
  await redis.publish(
    `project:${projectId}:progress`,
    JSON.stringify({ step, progress, timestamp: Date.now() })
  );
}
