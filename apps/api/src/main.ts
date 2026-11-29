import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module';
import { getEnv } from './config/env';

export async function createApiApp(): Promise<NestFastifyApplication> {
  const env = getEnv();
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: env.NODE_ENV !== 'test' }),
  );

  app.enableCors({
    origin: env.CORS_ORIGIN.split(',').map((item) => item.trim()),
    credentials: true,
  });

  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  return app;
}

async function bootstrap(): Promise<void> {
  const env = getEnv();
  const app = await createApiApp();
  await app.listen(env.PORT, env.HOST);
}

if (require.main === module) {
  void bootstrap();
}
