import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bull";
import { Queue } from "bull";
import { PrismaService } from "../../libs/prisma/prisma.service";
import { QUEUE_NAMES } from "../../libs/bull/bull.constants";
import { CreateProjectDto, UpdateProjectDto } from "./dto/project.dto";

@Injectable()
export class ProjectsService {
  constructor(
    private prisma: PrismaService,
    @InjectQueue(QUEUE_NAMES.AI_GENERATE) private aiQueue: Queue,
    @InjectQueue(QUEUE_NAMES.CRAWLER_RUN) private crawlerQueue: Queue
  ) {}

  async create(userId: string, dto: CreateProjectDto) {
    return this.prisma.project.create({
      data: { userId, ...dto },
    });
  }

  async findAllByUser(userId: string) {
    return this.prisma.project.findMany({
      where: { userId },
      include: { _count: { select: { files: true, contents: true } } },
      orderBy: { updatedAt: "desc" },
    });
  }

  async findById(id: string) {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: { files: true, contents: true, snsPackages: true },
    });
    if (!project) throw new NotFoundException("프로젝트를 찾을 수 없습니다");
    return project;
  }

  async update(id: string, dto: UpdateProjectDto) {
    await this.ensureExists(id);
    return this.prisma.project.update({ where: { id }, data: dto });
  }

  async delete(id: string) {
    await this.ensureExists(id);
    return this.prisma.project.delete({ where: { id } });
  }

  /** AI 콘텐츠 생성 작업을 큐에 등록 */
  async enqueueGenerate(projectId: string) {
    await this.prisma.project.update({
      where: { id: projectId },
      data: { status: "PROCESSING" },
    });

    const job = await this.aiQueue.add("generate-content", {
      projectId,
      timestamp: new Date().toISOString(),
    }, {
      attempts: 3,
      backoff: { type: "exponential", delay: 5000 },
      removeOnComplete: true,
    });

    return { jobId: job.id, status: "queued" };
  }

  /** URL 크롤링 작업을 큐에 등록 */
  async enqueueCrawl(projectId: string, url: string) {
    const job = await this.crawlerQueue.add("crawl-url", {
      projectId,
      url,
      timestamp: new Date().toISOString(),
    }, {
      attempts: 2,
      removeOnComplete: true,
    });

    return { jobId: job.id, status: "queued" };
  }

  private async ensureExists(id: string) {
    const exists = await this.prisma.project.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException("프로젝트를 찾을 수 없습니다");
  }
}
