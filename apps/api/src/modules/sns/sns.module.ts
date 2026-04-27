import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bull";
import { SnsService } from "./sns.service";
import { SnsController } from "./sns.controller";
import { QUEUE_NAMES } from "../../libs/bull/bull.constants";

@Module({
  imports: [BullModule.registerQueue({ name: QUEUE_NAMES.SNS_PACKAGE })],
  controllers: [SnsController],
  providers: [SnsService],
})
export class SnsModule {}
