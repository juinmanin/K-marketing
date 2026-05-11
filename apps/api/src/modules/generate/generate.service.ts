import { Injectable } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bull";
import { Queue } from "bull";
import { PrismaService } from "../../libs/prisma/prisma.service";
import { QUEUE_NAMES } from "../../libs/bull/bull.constants";

@Injectable()
export class GenerateService {
  constructor(
    private prisma: PrismaService,
    @InjectQueue(QUEUE_NAMES.AI_GENERATE) private aiQueue: Queue
  ) {}

  /** 생성된 콘텐츠 목록 조회 */
  async findByProject(projectId: string) {
    return this.prisma.generatedContent.findMany({
      where: { projectId },
      orderBy: { version: "desc" },
    });
  }

  /** 특정 버전 콘텐츠 조회 */
  async findOne(id: string) {
    return this.prisma.generatedContent.findUnique({ where: { id } });
  }

  /** 작업 상태 조회 */
  async getJobStatus(jobId: string) {
    const job = await this.aiQueue.getJob(jobId);
    if (!job) return { status: "not_found" };
    const state = await job.getState();
    const progress = job.progress();
    return { jobId, status: state, progress };
  }
}
