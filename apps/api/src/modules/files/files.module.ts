import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bull";
import { FilesController } from "./files.controller";
import { FilesService } from "./files.service";
import { QUEUE_NAMES } from "../../libs/bull/bull.constants";

@Module({
  imports: [
    BullModule.registerQueue({ name: QUEUE_NAMES.FILE_PARSE }),
  ],
  controllers: [FilesController],
  providers: [FilesService],
  exports: [FilesService],
})
export class FilesModule {}
