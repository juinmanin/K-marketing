import {
  Controller, Post, Get, Delete,
  Param, UseGuards, UseInterceptors, UploadedFile,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from "@nestjs/swagger";
import { FilesService } from "./files.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";

@ApiTags("Files")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("projects/:projectId/files")
export class FilesController {
  constructor(private files: FilesService) {}

  @Post()
  @ApiOperation({ summary: "파일 업로드" })
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: 50 * 1024 * 1024 } }))
  async upload(
    @Param("projectId") projectId: string,
    @UploadedFile() file: Express.Multer.File
  ) {
    const record = await this.files.uploadFile(projectId, file);
    return { success: true, data: record };
  }

  @Get()
  @ApiOperation({ summary: "프로젝트 파일 목록" })
  async list(@Param("projectId") projectId: string) {
    const list = await this.files.findByProject(projectId);
    return { success: true, data: list };
  }

  @Delete(":fileId")
  @ApiOperation({ summary: "파일 삭제" })
  async remove(@Param("fileId") fileId: string) {
    await this.files.deleteFile(fileId);
    return { success: true };
  }
}
