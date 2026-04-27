import Queue from "bull";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * 크롤러 서비스
 * 스마트스토어, 쿠팡 등 동적 페이지를 Playwright로 크롤링합니다.
 */
async function main() {
  console.log("🕷️ KExport Crawler starting...");

  const queue = new Queue("crawler:run", {
    redis: {
      host: process.env.REDIS_HOST || "localhost",
      port: parseInt(process.env.REDIS_PORT || "6379", 10),
    },
  });

  queue.process("crawl-url", async (job) => {
    const { projectId, url } = job.data;
    console.log(`🔗 Crawling: ${url} for project ${projectId}`);

    try {
      const result = await crawlPage(url);

      // 크롤링 결과를 ProjectFile로 저장
      await prisma.projectFile.create({
        data: {
          projectId,
          fileType: "crawled_page",
          s3Key: `crawled/${projectId}/${Date.now()}.json`,
          parsed: result as any,
        },
      });

      console.log(`✅ Crawled: ${url}`);
      return result;
    } catch (error) {
      console.error(`❌ Crawl failed for ${url}:`, error);
      throw error;
    }
  });

  console.log("✅ Crawler listening on queue: crawler:run");

  process.on("SIGTERM", async () => {
    await queue.close();
    await prisma.$disconnect();
    process.exit(0);
  });
}

/**
 * Playwright를 사용한 동적 페이지 크롤링
 * TODO: 실제 Playwright 연동
 */
async function crawlPage(url: string) {
  // 스마트스토어 패턴 감지
  const isNaverStore = url.includes("smartstore.naver.com");
  const isCoupang = url.includes("coupang.com");

  console.log(
    `  → 플랫폼: ${isNaverStore ? "스마트스토어" : isCoupang ? "쿠팡" : "기타"}`
  );

  // TODO: Playwright 실제 구현
  // const browser = await chromium.launch({ headless: true });
  // const page = await browser.newPage();
  // await page.goto(url, { waitUntil: 'networkidle' });

  return {
    url,
    platform: isNaverStore ? "naver" : isCoupang ? "coupang" : "other",
    title: "[크롤링된 제품명]",
    description: "[크롤링된 제품 설명]",
    price: null,
    images: [] as string[],
    specs: {} as Record<string, string>,
    crawledAt: new Date().toISOString(),
  };
}

main().catch((err) => {
  console.error("❌ Crawler failed:", err);
  process.exit(1);
});
