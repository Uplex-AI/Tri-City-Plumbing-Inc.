import type { AdminUser, StaffPermission } from '../src/shared/types';
import { hasPermission } from '../src/shared/validators';

export interface AuthUser extends AdminUser {
  passwordHash?: string;
}

const SESSION_COOKIE_NAME = 'tcp_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const textEncoder = new TextEncoder();

function sessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) return configured;
  return 'dev-only-insecure-session-secret';
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let index = 0; index < bytes.length; index += 1) binary += String.fromCharCode(bytes[index]);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/g, '');
}

function base64UrlToBytes(value: string): Uint8Array {
  const padded = value.replaceAll('-', '+').replaceAll('_', '/') + '==='.slice((value.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', textEncoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100_000 },
    key,
    256,
  );
  return `pbkdf2:100000:${bytesToBase64Url(salt)}:${bytesToBase64Url(new Uint8Array(bits))}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [scheme, iterationsRaw, saltRaw, hashRaw] = storedHash.split(':');
  if (scheme !== 'pbkdf2' || !iterationsRaw || !saltRaw || !hashRaw) return false;
  const iterations = Number(iterationsRaw);
  if (!Number.isFinite(iterations) || iterations < 10_000) return false;
  const saltBytes = base64UrlToBytes(saltRaw);
  const salt = new Uint8Array(new ArrayBuffer(saltBytes.byteLength));
  salt.set(saltBytes);
  const key = await crypto.subtle.importKey('raw', textEncoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  const actual = bytesToBase64Url(new Uint8Array(bits));
  if (actual.length !== hashRaw.length) return false;
  let mismatch = 0;
  for (let index = 0; index < actual.length; index += 1) mismatch |= actual.charCodeAt(index) ^ hashRaw.charCodeAt(index);
  return mismatch === 0;
}

export function generateSessionToken(): { rawToken: string; tokenHash: string; expiresAt: string } {
  const raw = crypto.getRandomValues(new Uint8Array(32));
  const rawToken = bytesToBase64Url(raw);
  return {
    rawToken,
    tokenHash: '',
    expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
  };
}

export async function hashSessionToken(rawToken: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(sessionSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, textEncoder.encode(rawToken));
  return bytesToBase64Url(new Uint8Array(signature));
}

export function sessionCookie(rawToken: string, secure: boolean): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function clearSessionCookie(secure: boolean): string {
  const parts = [`${SESSION_COOKIE_NAME}=`, 'HttpOnly', 'Path=/', 'SameSite=Lax', 'Max-Age=0'];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function extractToken(header: string | undefined, cookieHeader: string | undefined): string | null {
  if (header?.toLowerCase().startsWith('bearer ')) return header.slice(7).trim();
  if (!cookieHeader) return null;
  for (const pair of cookieHeader.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    if (pair.slice(0, idx).trim() === SESSION_COOKIE_NAME) return decodeURIComponent(pair.slice(idx + 1).trim());
  }
  return null;
}

export function hasStaffPermission(user: AdminUser, permission: StaffPermission): boolean {
  return hasPermission(user, permission);
}
