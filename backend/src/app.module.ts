import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import * as Joi from 'joi';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AppointmentsModule } from './appointments/appointments.module';
import { AuthModule } from './auth/auth.module';
import { ClinicsModule } from './clinics/clinics.module';
import { CompaniesModule } from './companies/companies.module';
import { DocumentsModule } from './documents/documents.module';
import { EmployeesModule } from './employees/employees.module';
import { WhatsAppModule } from './whatsapp/whatsapp.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        NODE_ENV: Joi.string()
          .valid('development', 'production', 'test')
          .default('development'),
        PORT: Joi.number().default(3000),
        DATABASE_URL: Joi.string().required(),
        JWT_SECRET: Joi.string().min(32).required(),
        REDIS_URL: Joi.string().required(),
        WA_PHONE_NUMBER_ID: Joi.string().required(),
        WA_ACCESS_TOKEN: Joi.string().required(),
        WA_WEBHOOK_VERIFY_TOKEN: Joi.string().required(),
        WA_APP_SECRET: Joi.string().required(),
        WA_GRAPH_API_BASE_URL: Joi.string()
          .uri()
          .default('https://graph.facebook.com/v20.0'),
        WHATSAPP_AUTH_DIR: Joi.string().default('storage/whatsapp-auth'),
        ANTHROPIC_API_KEY: Joi.string().required(),
        ANTHROPIC_MODEL: Joi.string().default('claude-haiku-4-5-20251001'),
      }),
    }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 60 }]),
    EventEmitterModule.forRoot(),
    AuthModule,
    CompaniesModule,
    EmployeesModule,
    ClinicsModule,
    AppointmentsModule,
    DocumentsModule,
    WhatsAppModule,
  ],
  controllers: [AppController],
  providers: [AppService, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
