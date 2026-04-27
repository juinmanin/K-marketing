import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../libs/prisma/prisma.service";

@Injectable()
export class ExportService {
  constructor(private prisma: PrismaService) {}

  /** 콘텐츠를 HTML 파일로 내보내기 (TODO) */
  async exportHtml(contentId: string) {
    const content = await this.prisma.generatedContent.findUnique({
      where: { id: contentId },
    });
    return { html: content?.html, format: "html" };
  }

  /** 콘텐츠를 PDF로 내보내기 (TODO: Puppeteer 활용) */
  async exportPdf(contentId: string) {
    // TODO: Puppeteer로 HTML → PDF 변환
    return { url: null, format: "pdf", status: "not_implemented" };
  }
}
