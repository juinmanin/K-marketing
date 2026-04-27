import Queue from "bull";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * 파일 파싱 워커
 * PDF, 이미지, 문서 등을 텍스트/구조화 데이터로 변환합니다.
 */
async function main() {
  console.log("📄 KExport File Worker starting...");

  const queue = new Queue("file:parse", {
    redis: {
      host: process.env.REDIS_HOST || "localhost",
      port: parseInt(process.env.REDIS_PORT || "6379", 10),
    },
  });

  queue.process("parse-file", async (job) => {
    const { fileId, projectId, s3Key, mimeType } = job.data;
    console.log(`📂 Parsing file ${fileId} (${mimeType})`);

    try {
      let parsed: Record<string, unknown>;

      if (mimeType === "application/pdf") {
        parsed = await parsePdf(s3Key);
      } else if (mimeType.startsWith("image/")) {
        parsed = await parseImage(s3Key);
      } else if (
        mimeType.includes("word") ||
        mimeType.includes("document")
      ) {
        parsed = await parseDocument(s3Key);
      } else {
        parsed = { type: "unsupported", mimeType, raw: null };
      }

      // 결과를 DB에 저장
      await prisma.projectFile.update({
        where: { id: fileId },
        data: { parsed: parsed as any },
      });

      console.log(`✅ File ${fileId} parsed successfully`);
      return parsed;
    } catch (error) {
      console.error(`❌ Failed to parse file ${fileId}:`, error);
      throw error;
    }
  });

  console.log("✅ File Worker listening on queue: file:parse");

  process.on("SIGTERM", async () => {
    await queue.close();
    await prisma.$disconnect();
    process.exit(0);
  });
}

// ─── Parser Stubs ────────────────────────────────────────────

async function parsePdf(s3Key: string) {
  // TODO: S3에서 파일 다운로드 → pdf-parse로 텍스트 추출
  console.log(`  → PDF 파싱: ${s3Key}`);
  return {
    type: "pdf",
    title: "Extracted Document Title",
    text: "[Extracted text content from PDF]",
    pages: 1,
    images: [],
    tables: [],
  };
}

async function parseImage(s3Key: string) {
  // TODO: Google Vision OCR 또는 Tesseract로 텍스트 추출
  console.log(`  → 이미지 OCR: ${s3Key}`);
  return {
    type: "image",
    ocrText: "[OCR extracted text]",
    dimensions: { width: 0, height: 0 },
    labels: [],
  };
}

async function parseDocument(s3Key: string) {
  // TODO: python-docx 또는 mammoth.js로 텍스트 추출
  console.log(`  → 문서 파싱: ${s3Key}`);
  return {
    type: "document",
    title: "Document Title",
    text: "[Extracted document content]",
    sections: [],
  };
}

main().catch((err) => {
  console.error("❌ File Worker failed:", err);
  process.exit(1);
});
