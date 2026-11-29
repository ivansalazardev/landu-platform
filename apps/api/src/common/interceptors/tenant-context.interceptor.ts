import { AsyncLocalStorage } from 'node:async_hooks';
import {
  Injectable,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import type { AuthSessionUser } from '@landu/contracts';
import { Observable } from 'rxjs';
import type { AuthenticatedRequest } from '../guards/roles.decorator';

export interface TenantRlsContext {
  userId: string;
  organizationId: string;
  role: AuthSessionUser['role'];
  orgType: AuthSessionUser['orgType'];
  sqlSetLocalStatements: [string, string];
}

const tenantStorage = new AsyncLocalStorage<TenantRlsContext>();

export function getActiveTenantContext(): TenantRlsContext | undefined {
  return tenantStorage.getStore();
}

/**
 * Propagates the authenticated organization_id and user_id into AsyncLocalStorage
 * and prepares PostgreSQL SET LOCAL session parameters to activate RLS policies.
 */
@Injectable()
export class TenantContextInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = req.user;
    if (!user) {
      return next.handle();
    }

    const rlsContext: TenantRlsContext = {
      userId: user.userId,
      organizationId: user.organizationId,
      role: user.role,
      orgType: user.orgType,
      sqlSetLocalStatements: [
        `SET LOCAL app.current_user_id = '${user.userId}'`,
        `SET LOCAL app.current_org_id = '${user.organizationId}'`,
      ],
    };

    return new Observable((subscriber) => {
      tenantStorage.run(rlsContext, () => {
        const sub = next.handle().subscribe({
          next: (val) => subscriber.next(val),
          error: (err) => subscriber.error(err),
          complete: () => subscriber.complete(),
        });
        return () => sub.unsubscribe();
      });
    });
  }
}
