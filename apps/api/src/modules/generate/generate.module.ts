import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bull";
import { GenerateController } from "./generate.controller";
import { GenerateService } from "./generate.service";
import { QUEUE_NAMES } from "../../libs/bull/bull.constants";

@Module({
  imports: [
    BullModule.registerQueue({ name: QUEUE_NAMES.AI_GENERATE }),
  ],
  controllers: [GenerateController],
  providers: [GenerateService],
})
export class GenerateModule {}
