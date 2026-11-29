import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  AuthSessionUserSchema,
  RegisterOrganizationDtoSchema,
  UpdateKybStatusDtoSchema,
  type AuthSessionUser,
} from '@landu/contracts';
import { JwtAuthGuard, signLanduJwt } from '../../common/guards/jwt-auth.guard';
import { CurrentTenant, Public, Roles } from '../../common/guards/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import {
  TenantContextInterceptor,
  getActiveTenantContext,
} from '../../common/interceptors/tenant-context.interceptor';
import { IdentityService } from './identity.service';

@Controller('identity')
@UseGuards(JwtAuthGuard, RolesGuard)
@UseInterceptors(TenantContextInterceptor)
export class IdentityController {
  constructor(@Inject(IdentityService) private readonly identityService: IdentityService) {}

  @Public()
  @Post('auth/token')
  issueSignedToken(@Body() body: unknown) {
    const parsed = AuthSessionUserSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return {
      accessToken: signLanduJwt(parsed.data),
      tokenType: 'Bearer',
      tenant: parsed.data,
    };
  }

  @Post('organizations')
  registerOrganization(
    @CurrentTenant() actor: AuthSessionUser,
    @Body() body: unknown,
  ) {
    const parsed = RegisterOrganizationDtoSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.identityService.registerOrganization(parsed.data, actor.userId);
  }

  @Get('organizations/:orgId')
  getOrganization(
    @CurrentTenant() actor: AuthSessionUser,
    @Param('orgId') orgId: string,
  ) {
    const org = this.identityService.getOrganizationForActor(actor, orgId);
    const rls = getActiveTenantContext();
    return {
      organization: org,
      rlsSessionActive: Boolean(rls && rls.organizationId === actor.organizationId),
    };
  }

  @Get('organizations/:orgId/kyb')
  getKybStatus(
    @CurrentTenant() actor: AuthSessionUser,
    @Param('orgId') orgId: string,
  ) {
    return this.identityService.getKybStatus(actor, orgId);
  }

  @Patch('organizations/:orgId/kyb')
  @Roles('landu_admin', 'landu_mediator')
  updateKybStatus(@Param('orgId') orgId: string, @Body() body: unknown) {
    const parsed = UpdateKybStatusDtoSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.identityService.updateKybStatus(orgId, parsed.data);
  }
}
