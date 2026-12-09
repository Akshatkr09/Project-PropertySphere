import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { z } from 'zod';
import { prisma } from './prisma';
import { config } from './config';
import { HttpError } from './errors';
export type Role = 'OWNER' | 'BROKER' | 'TENANT' | 'FACILITY_MANAGER' | 'ADMIN';
export interface AuthUser { id: string; email: string; fullName: string; role: Role }
declare global { namespace Express { interface Request { user?: AuthUser } } }
const hash = (value: string) => crypto.createHash('sha256').update(value).digest('hex');
const accessClaims = (user: AuthUser) => ({ sub: user.id, email: user.email, role: user.role });
export async function issueTokens(user: AuthUser) {
  const accessToken = jwt.sign(accessClaims(user), config.jwtAccessSecret, { expiresIn: config.accessTokenTtl as jwt.SignOptions['expiresIn'] });
  const refreshToken = crypto.randomBytes(48).toString('base64url');
  await prisma.refreshToken.create({ data: { userId: user.id, tokenHash: hash(refreshToken), expiresAt: new Date(Date.now() + config.refreshTokenDays * 86400000) } });
  return { accessToken, refreshToken };
}
export async function register(input: unknown) {
  const data = z.object({ email: z.string().email().max(254), password: z.string().min(10).max(72), fullName: z.string().trim().min(2).max(100), phone: z.string().max(30).optional(), accountType: z.enum(['TENANT','OWNER']).default('TENANT') }).parse(input);
  const user = await prisma.user.create({ data: { email: data.email.toLowerCase(), passwordHash: await bcrypt.hash(data.password, 12), fullName: data.fullName, phone: data.phone, role: data.accountType } });
  const tokens = await issueTokens({ id:user.id,email:user.email,fullName:user.fullName,role:user.role });
  return { user: { id:user.id,email:user.email,fullName:user.fullName,role:user.role }, ...tokens };
}
export async function login(input: unknown) {
  const data = z.object({ email: z.string().email(), password: z.string().min(1).max(72) }).parse(input);
  const user = await prisma.user.findUnique({ where: { email:data.email.toLowerCase() } });
  if (!user || !user.isActive || !(await bcrypt.compare(data.password, user.passwordHash))) throw new HttpError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  const tokens = await issueTokens({ id:user.id,email:user.email,fullName:user.fullName,role:user.role });
  return { user: { id:user.id,email:user.email,fullName:user.fullName,role:user.role }, ...tokens };
}
export async function refresh(input: unknown) {
  const { refreshToken } = z.object({ refreshToken: z.string().min(20) }).parse(input);
  const current = await prisma.refreshToken.findUnique({ where: { tokenHash:hash(refreshToken) }, include: { user:true } });
  if (!current || current.revokedAt || current.expiresAt <= new Date() || !current.user.isActive) throw new HttpError(401, 'Session expired. Please sign in again.', 'SESSION_EXPIRED');
  const user = current.user;
  const authUser = { id:user.id,email:user.email,fullName:user.fullName,role:user.role } as AuthUser;
  const accessToken = jwt.sign(accessClaims(authUser), config.jwtAccessSecret, { expiresIn: config.accessTokenTtl as jwt.SignOptions['expiresIn'] });
  const replacement = crypto.randomBytes(48).toString('base64url');
  await prisma.$transaction(async tx => {
    const revoked = await tx.refreshToken.updateMany({ where:{ id:current.id, revokedAt:null, expiresAt:{gt:new Date()} }, data:{ revokedAt:new Date() } });
    if (revoked.count !== 1) throw new HttpError(401, 'Session expired. Please sign in again.', 'SESSION_EXPIRED');
    await tx.refreshToken.create({ data:{ userId:user.id, tokenHash:hash(replacement), expiresAt:new Date(Date.now()+config.refreshTokenDays*86400000) } });
  });
  return { user: { id:user.id,email:user.email,fullName:user.fullName,role:user.role }, accessToken, refreshToken:replacement };
}
export async function logout(input: unknown) {
  const { refreshToken } = z.object({ refreshToken:z.string().min(20) }).parse(input);
  await prisma.refreshToken.updateMany({ where:{ tokenHash:hash(refreshToken),revokedAt:null }, data:{revokedAt:new Date()} });
  return { success:true };
}
export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return next(new HttpError(401, 'Sign in to continue.', 'UNAUTHENTICATED'));
  try {
    const claims = jwt.verify(token, config.jwtAccessSecret) as jwt.JwtPayload;
    req.user = { id:String(claims.sub),email:String(claims.email),fullName:'',role:claims.role as Role };
    return next();
  } catch { return next(new HttpError(401, 'Your session is invalid or expired.', 'INVALID_TOKEN')); }
}
export function allowRoles(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new HttpError(401,'Sign in to continue.','UNAUTHENTICATED'));
    if (!roles.includes(req.user.role)) return next(new HttpError(403,'You do not have permission to perform this action.','FORBIDDEN'));
    return next();
  };
}
