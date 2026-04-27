import Queue from "bull";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * SNS 패키지 생성 워커
 * 플랫폼별 이미지/캡션/해시태그를 생성합니다.
 */
async function main() {
  console.log("📱 KExport SNS Worker starting...");

  const queue = new Queue("sns:package", {
    redis: {
      host: process.env.REDIS_HOST || "localhost",
      port: parseInt(process.env.REDIS_PORT || "6379", 10),
    },
  });

  queue.process("generate-sns", async (job) => {
    const { projectId, platforms } = job.data;
    console.log(`📸 Generating SNS for project ${projectId}: ${platforms.join(", ")}`);

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: { contents: { orderBy: { version: "desc" }, take: 1 } },
    });

    if (!project) throw new Error("Project not found");

    const results = [];

    for (const platform of platforms) {
      const pkg = await generateForPlatform(platform, project);
      const saved = await prisma.snsPackage.create({
        data: {
          projectId,
          platform: pkg.platform,
          caption: pkg.caption,
          hashtags: pkg.hashtags,
          imageKey: pkg.imageKey,
        },
      });
      results.push(saved);
    }

    console.log(`✅ Generated ${results.length} SNS packages`);
    return results;
  });

  console.log("✅ SNS Worker listening on queue: sns:package");

  process.on("SIGTERM", async () => {
    await queue.close();
    await prisma.$disconnect();
    process.exit(0);
  });
}

/** 플랫폼별 SNS 콘텐츠 생성 (스텁) */
async function generateForPlatform(
  platform: string,
  project: { name: string; country: string; categoryId: string }
) {
  const PLATFORM_SPECS: Record<string, { maxChars: number; hashtagCount: number }> = {
    instagram: { maxChars: 2200, hashtagCount: 15 },
    facebook: { maxChars: 63206, hashtagCount: 5 },
    twitter: { maxChars: 280, hashtagCount: 3 },
    tiktok: { maxChars: 2200, hashtagCount: 10 },
  };

  const spec = PLATFORM_SPECS[platform] || PLATFORM_SPECS.instagram;
  const isMalaysia = /^(MY|Malaysia|말레이시아)$/i.test(project.country);
  const caption = isMalaysia
    ? `${project.name} untuk pasaran Malaysia. Kualiti Korea, mesej yang jelas, dan bahan promosi yang sedia digunakan untuk pembeli tempatan. Hubungi kami untuk kerjasama pengedaran.`
    : `${project.name} for ${project.country}. Korean quality, clear buyer benefits, and export-ready promotional assets for local channels. Contact us for partnership.`;
  const hashtags = isMalaysia
    ? ["#ProdukKorea", "#Malaysia", "#KualitiPremium", "#EksportKorea", "#PerniagaanMalaysia"]
    : ["#KoreanProduct", "#ExportReady", "#PremiumQuality", "#GlobalMarketing", "#B2B"];

  return {
    platform,
    caption: caption.slice(0, spec.maxChars),
    hashtags: hashtags.slice(0, spec.hashtagCount).join(" "),
    imageKey: null as string | null,
  };

  // TODO: LLM으로 캡션/해시태그 생성
  return {
    platform,
    caption: `✨ ${project.name} - Now available for ${project.country}! Premium quality from Korea. Shop now! 🇰🇷`.slice(
      0,
      spec.maxChars
    ),
    hashtags: Array.from(
      { length: spec.hashtagCount },
      (_, i) => `#koreanproduct${i + 1}`
    ).join(" "),
    imageKey: null as string | null,
  };
}

main().catch((err) => {
  console.error("❌ SNS Worker failed:", err);
  process.exit(1);
});
