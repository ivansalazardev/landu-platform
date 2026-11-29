import {
  ForbiddenException,
  Inject,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { MemberRole } from '@landu/contracts';
import { ROLES_KEY, type AuthenticatedRequest } from './roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<MemberRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!req.user) {
      throw new ForbiddenException('Missing authenticated tenant principal');
    }

    if (!requiredRoles.includes(req.user.role)) {
      throw new ForbiddenException(
        `Role '${req.user.role}' is not permitted; required: ${requiredRoles.join(', ')}`,
      );
    }

    return true;
  }
}
