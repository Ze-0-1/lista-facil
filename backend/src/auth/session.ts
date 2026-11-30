import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { CookieOptions, Request } from 'express';
import { config } from '../config.js';

export type Session = { sub: string; jti: string; exp: number };
export type SessionRequest = Request & { session?: Session };

const prefix = config.secureCookies ? '__Host-' : '';
export const authCookie = `${prefix}lista_facil_auth`;
export const csrfCookie = `${prefix}lista_facil_csrf`;
export const csrfHeader = 'X-CSRFToken';
export const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: config.secureCookies,
  sameSite: 'lax',
  path: '/',
};

function csrfSignature(nonce: string, session?: Session): Buffer {
  return createHmac('sha256', config.csrfSecret)
    .update(`${session?.jti ?? 'anonimo'}:${nonce}`)
    .digest();
}

function validCsrf(token: unknown, session?: Session): token is string {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}\.[a-f0-9]{64}$/.test(token)) return false;
  const [nonce, signature] = token.split('.');
  return timingSafeEqual(Buffer.from(signature, 'hex'), csrfSignature(nonce, session));
}

export function issueCsrf(request: SessionRequest): string {
  const current: unknown = request.cookies[csrfCookie];
  if (validCsrf(current, request.session)) return current;
  const nonce = randomBytes(32).toString('hex');
  return `${nonce}.${csrfSignature(nonce, request.session).toString('hex')}`;
}

export function matchesCsrf(request: SessionRequest): boolean {
  const header = request.get(csrfHeader);
  const cookie: unknown = request.cookies[csrfCookie];
  return request.get('origin') === config.origin
    && header === cookie
    && validCsrf(header, request.session);
}
