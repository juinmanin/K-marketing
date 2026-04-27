import { Controller, Get, Param, UseGuards } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { GenerateService } from "./generate.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";

@ApiTags("Generate")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("projects/:projectId/generate")
export class GenerateController {
  constructor(private generate: GenerateService) {}

  @Get("contents")
  @ApiOperation({ summary: "생성된 콘텐츠 목록" })
  async listContents(@Param("projectId") projectId: string) {
    const list = await this.generate.findByProject(projectId);
    return { success: true, data: list };
  }

  @Get("contents/:contentId")
  @ApiOperation({ summary: "콘텐츠 상세 조회" })
  async getContent(@Param("contentId") contentId: string) {
    const content = await this.generate.findOne(contentId);
    return { success: true, data: content };
  }

  @Get("jobs/:jobId")
  @ApiOperation({ summary: "AI 생성 작업 상태 조회" })
  async jobStatus(@Param("jobId") jobId: string) {
    const status = await this.generate.getJobStatus(jobId);
    return { success: true, data: status };
  }
}
