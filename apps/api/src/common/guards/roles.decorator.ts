import { createParamDecorator, SetMetadata, type ExecutionContext } from '@nestjs/common';
import type { AuthSessionUser, MemberRole } from '@landu/contracts';

export const ROLES_KEY = 'landu:roles';
export const IS_PUBLIC_KEY = 'landu:is_public';

export const Roles = (...roles: MemberRole[]) => SetMetadata(ROLES_KEY, roles);
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export interface AuthenticatedRequest {
  user?: AuthSessionUser;
  headers: Record<string, string | string[] | undefined>;
}

export const CurrentTenant = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthSessionUser | undefined => {
    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    return req.user;
  },
);
