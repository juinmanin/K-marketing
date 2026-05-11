import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bull";
import { ProjectsController } from "./projects.controller";
import { ProjectsService } from "./projects.service";
import { QUEUE_NAMES } from "../../libs/bull/bull.constants";

@Module({
  imports: [
    BullModule.registerQueue(
      { name: QUEUE_NAMES.AI_GENERATE },
      { name: QUEUE_NAMES.CRAWLER_RUN }
    ),
  ],
  controllers: [ProjectsController],
  providers: [ProjectsService],
  exports: [ProjectsService],
})
export class ProjectsModule {}
