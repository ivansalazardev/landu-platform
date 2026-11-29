import crypto from 'node:crypto';
import {
  Inject,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthSessionUserSchema, type AuthSessionUser } from '@landu/contracts';
import { getEnv } from '../../config/env';
import { IS_PUBLIC_KEY, type AuthenticatedRequest } from './roles.decorator';

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, 'base64').toString('utf8');
}

export function signLanduJwt(
  payload: AuthSessionUser,
  secret: string = getEnv().JWT_SECRET,
  expiresInSeconds = 3600,
): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = base64UrlEncode(
    JSON.stringify({
      sub: payload.userId,
      email: payload.email,
      organization_id: payload.organizationId,
      org_type: payload.orgType,
      role: payload.role,
      iat: now,
      exp: now + expiresInSeconds,
    }),
  );
  const signature = base64UrlEncode(
    crypto.createHmac('sha256', secret).update(`${header}.${body}`).digest(),
  );
  return `${header}.${body}.${signature}`;
}

export function verifyLanduJwt(
  token: string,
  secret: string = getEnv().JWT_SECRET,
): AuthSessionUser {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new UnauthorizedException('Malformed JWT token');
  }
  const [header, body, sig] = parts as [string, string, string];
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', secret).update(`${header}.${body}`).digest(),
  );
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new UnauthorizedException('Invalid JWT signature');
  }

  const decoded = JSON.parse(base64UrlDecode(body)) as Record<string, unknown>;
  const now = Math.floor(Date.now() / 1000);
  if (typeof decoded.exp === 'number' && decoded.exp < now) {
    throw new UnauthorizedException('JWT token expired');
  }

  const parsed = AuthSessionUserSchema.safeParse({
    userId: decoded.sub ?? decoded.userId,
    email: decoded.email,
    organizationId: decoded.organization_id ?? decoded.organizationId,
    orgType: decoded.org_type ?? decoded.orgType,
    role: decoded.role,
  });

  if (!parsed.success) {
    throw new UnauthorizedException('JWT claims missing required tenant context');
  }
  return parsed.data;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authHeader = req.headers.authorization;
    const raw = Array.isArray(authHeader) ? authHeader[0] : authHeader;
    if (!raw || !raw.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing Bearer JWT authorization header');
    }

    const token = raw.slice('Bearer '.length).trim();
    req.user = verifyLanduJwt(token);
    return true;
  }
}
