import { Controller, Get, Post, Param, Body, UseGuards } from "@nestjs/common";
import { ApiTags, ApiBearerAuth, ApiOperation } from "@nestjs/swagger";
import { SnsService } from "./sns.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";

@ApiTags("SNS")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("projects/:projectId/sns")
export class SnsController {
  constructor(private sns: SnsService) {}

  @Get()
  @ApiOperation({ summary: "SNS 패키지 목록" })
  async list(@Param("projectId") projectId: string) {
    return { success: true, data: await this.sns.findByProject(projectId) };
  }

  @Post("generate")
  @ApiOperation({ summary: "SNS 콘텐츠 생성 요청" })
  async generate(
    @Param("projectId") projectId: string,
    @Body() body: { platforms: string[] }
  ) {
    const result = await this.sns.enqueueGenerate(projectId, body.platforms);
    return { success: true, data: result };
  }
}
