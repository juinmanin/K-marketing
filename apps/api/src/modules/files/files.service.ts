import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bull";
import { Queue } from "bull";
import { PrismaService } from "../../libs/prisma/prisma.service";
import { QUEUE_NAMES } from "../../libs/bull/bull.constants";

@Injectable()
export class FilesService {
  constructor(
    private prisma: PrismaService,
    @InjectQueue(QUEUE_NAMES.FILE_PARSE) private parseQueue: Queue
  ) {}

  /**
   * 파일 메타 저장 & S3 업로드 (TODO: S3 연동)
   * 현재는 DB 레코드만 생성합니다.
   */
  async uploadFile(
    projectId: string,
    file: Express.Multer.File
  ) {
    // TODO: S3 업로드 후 실제 key 사용
    const s3Key = `projects/${projectId}/${Date.now()}_${file.originalname}`;

    const record = await this.prisma.projectFile.create({
      data: {
        projectId,
        fileType: file.mimetype,
        s3Key,
      },
    });

    // 파일 파싱 큐에 등록 (PDF → 텍스트 추출 등)
    await this.parseQueue.add("parse-file", {
      fileId: record.id,
      projectId,
      s3Key,
      mimeType: file.mimetype,
    });

    return record;
  }

  async findByProject(projectId: string) {
    return this.prisma.projectFile.findMany({
      where: { projectId },
      orderBy: { createdAt: "desc" },
    });
  }

  async deleteFile(id: string) {
    const file = await this.prisma.projectFile.findUnique({ where: { id } });
    if (!file) throw new NotFoundException("파일을 찾을 수 없습니다");
    // TODO: S3에서도 삭제
    return this.prisma.projectFile.delete({ where: { id } });
  }
}
