import { Injectable } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bull";
import { Queue } from "bull";
import { PrismaService } from "../../libs/prisma/prisma.service";
import { QUEUE_NAMES } from "../../libs/bull/bull.constants";

@Injectable()
export class SnsService {
  constructor(
    private prisma: PrismaService,
    @InjectQueue(QUEUE_NAMES.SNS_PACKAGE) private snsQueue: Queue
  ) {}

  async findByProject(projectId: string) {
    return this.prisma.snsPackage.findMany({
      where: { projectId },
      orderBy: { createdAt: "desc" },
    });
  }

  async enqueueGenerate(projectId: string, platforms: string[]) {
    const job = await this.snsQueue.add("generate-sns", {
      projectId, platforms,
    }, { attempts: 3, removeOnComplete: true });
    return { jobId: job.id, status: "queued" };
  }
}
