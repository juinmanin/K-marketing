import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { BullModule } from "@nestjs/bull";
import { AppController } from "./app.controller";
import { PrismaModule } from "./libs/prisma/prisma.module";
import { AuthModule } from "./modules/auth/auth.module";
import { UsersModule } from "./modules/users/users.module";
import { ProjectsModule } from "./modules/projects/projects.module";
import { FilesModule } from "./modules/files/files.module";
import { GenerateModule } from "./modules/generate/generate.module";
import { SnsModule } from "./modules/sns/sns.module";
import { ExportModule } from "./modules/export/export.module";
import { HealthModule } from "./modules/health/health.module";

@Module({
  imports: [
    // Config
    ConfigModule.forRoot({ isGlobal: true }),

    // Bull Queue (Redis)
    BullModule.forRoot({
      redis: {
        host: process.env.REDIS_HOST || "localhost",
        port: parseInt(process.env.REDIS_PORT || "6379", 10),
      },
    }),

    // Core
    PrismaModule,

    // Feature Modules
    AuthModule,
    UsersModule,
    ProjectsModule,
    FilesModule,
    GenerateModule,
    SnsModule,
    ExportModule,
    HealthModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
