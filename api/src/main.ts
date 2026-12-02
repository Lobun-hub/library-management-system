import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const allowedOrigins = process.env.CORS_ORIGIN?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const defaultDevelopmentOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5174',
  ];
  if (
    process.env.NODE_ENV === 'production' &&
    (!allowedOrigins?.length || allowedOrigins.includes('*'))
  ) {
    throw new Error(
      'Set CORS_ORIGIN to an explicit comma-separated origin list in production.',
    );
  }
  app.enableCors({
    origin: allowedOrigins?.length
      ? allowedOrigins
      : defaultDevelopmentOrigins,
  });

  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }

  app.enableShutdownHooks();
  await app.listen(port);
}
await bootstrap();
