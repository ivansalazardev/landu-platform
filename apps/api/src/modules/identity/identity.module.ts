import { Module } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { TenantContextInterceptor } from '../../common/interceptors/tenant-context.interceptor';
import { IdentityController } from './identity.controller';
import { IdentityService } from './identity.service';

@Module({
  controllers: [IdentityController],
  providers: [IdentityService, JwtAuthGuard, RolesGuard, TenantContextInterceptor],
  exports: [IdentityService, JwtAuthGuard, RolesGuard, TenantContextInterceptor],
})
export class IdentityModule {}
