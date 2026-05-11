import { Controller, Get, Param, UseGuards } from "@nestjs/common";
import { ApiTags, ApiBearerAuth, ApiOperation } from "@nestjs/swagger";
import { ExportService } from "./export.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";

@ApiTags("Export")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("projects/:projectId/export")
export class ExportController {
  constructor(private exportSvc: ExportService) {}

  @Get("html/:contentId")
  @ApiOperation({ summary: "HTML 내보내기" })
  async html(@Param("contentId") contentId: string) {
    return { success: true, data: await this.exportSvc.exportHtml(contentId) };
  }

  @Get("pdf/:contentId")
  @ApiOperation({ summary: "PDF 내보내기" })
  async pdf(@Param("contentId") contentId: string) {
    return { success: true, data: await this.exportSvc.exportPdf(contentId) };
  }
}
