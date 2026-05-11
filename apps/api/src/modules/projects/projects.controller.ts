import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, UseGuards, HttpCode, HttpStatus,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { ProjectsService } from "./projects.service";
import { CreateProjectDto, UpdateProjectDto, CrawlRequestDto } from "./dto/project.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";

@ApiTags("Projects")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("projects")
export class ProjectsController {
  constructor(private projects: ProjectsService) {}

  @Post()
  @ApiOperation({ summary: "프로젝트 생성" })
  async create(
    @CurrentUser("id") userId: string,
    @Body() dto: CreateProjectDto
  ) {
    const project = await this.projects.create(userId, dto);
    return { success: true, data: project };
  }

  @Get()
  @ApiOperation({ summary: "내 프로젝트 목록" })
  async findAll(@CurrentUser("id") userId: string) {
    const list = await this.projects.findAllByUser(userId);
    return { success: true, data: list };
  }

  @Get(":id")
  @ApiOperation({ summary: "프로젝트 상세" })
  async findOne(@Param("id") id: string) {
    const project = await this.projects.findById(id);
    return { success: true, data: project };
  }

  @Patch(":id")
  @ApiOperation({ summary: "프로젝트 수정" })
  async update(@Param("id") id: string, @Body() dto: UpdateProjectDto) {
    const project = await this.projects.update(id, dto);
    return { success: true, data: project };
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "프로젝트 삭제" })
  async remove(@Param("id") id: string) {
    await this.projects.delete(id);
  }

  @Post(":id/generate")
  @ApiOperation({ summary: "AI 콘텐츠 생성 요청 (큐 등록)" })
  async generate(@Param("id") id: string) {
    const result = await this.projects.enqueueGenerate(id);
    return { success: true, data: result };
  }

  @Post(":id/crawl")
  @ApiOperation({ summary: "URL 크롤링 요청 (큐 등록)" })
  async crawl(@Param("id") id: string, @Body() dto: CrawlRequestDto) {
    const result = await this.projects.enqueueCrawl(id, dto.url);
    return { success: true, data: result };
  }
}
