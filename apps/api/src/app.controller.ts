import { Controller, Get } from "@nestjs/common";
import { ApiExcludeController } from "@nestjs/swagger";

@ApiExcludeController()
@Controller()
export class AppController {
  @Get()
  getRoot() {
    return {
      name: "KExport API",
      status: "ok",
      version: "1.0",
      apiPrefix: "/api/v1",
      health: "/api/v1/health",
      docs: "/docs",
    };
  }
}
