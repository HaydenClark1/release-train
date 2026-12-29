import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // All routes are served under /api so the frontend can proxy cleanly.
  app.setGlobalPrefix('api');

  // Allow the frontend origin(s) to call the API from the browser.
  const origins = (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  app.enableCors({ origin: origins });

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);

  Logger.log(`Release-train backend listening on http://localhost:${port}/api`, 'Bootstrap');
}

bootstrap();
