import { NestFactory } from "@nestjs/core";
import { RequestMethod, ValidationPipe } from "@nestjs/common";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { AppModule } from "./app.module";

type RootResponse = {
  json: (body: unknown) => void;
};

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.getHttpAdapter().getInstance().get("/", (_req: unknown, res: RootResponse) => {
    res.json({
      name: "KExport API",
      status: "ok",
      version: "1.0",
      apiPrefix: "/api/v1",
      health: "/api/v1/health",
      docs: "/docs",
    });
  });

  // Global prefix
  app.setGlobalPrefix("api/v1", {
    exclude: [{ path: "", method: RequestMethod.GET }],
  });

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    })
  );

  // CORS
  app.enableCors({
    origin: process.env.NODE_ENV === "production"
      ? ["https://kexport.com"]
      : ["http://localhost:3000"],
    credentials: true,
  });

  // Swagger
  if (process.env.NODE_ENV !== "production") {
    const config = new DocumentBuilder()
      .setTitle("KExport API")
      .setDescription("한국 수출 콘텐츠 플랫폼 API")
      .setVersion("1.0")
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup("docs", app, document);
  }

  const port = process.env.PORT || 4000;
  await app.listen(port);
  console.log(`🚀 KExport API running on http://localhost:${port}`);
  console.log(`📚 Swagger docs at http://localhost:${port}/docs`);
}
bootstrap();
