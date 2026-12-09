import dotenv from 'dotenv';
dotenv.config({ path: process.env.ENV_FILE || '.env' });
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}
export const config = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? process.env.API_PORT ?? 4000),
  databaseUrl: required('DATABASE_URL'),
  jwtAccessSecret: required('JWT_ACCESS_SECRET'),
  jwtRefreshSecret: required('JWT_REFRESH_SECRET'),
  accessTokenTtl: process.env.ACCESS_TOKEN_TTL ?? '15m',
  refreshTokenDays: Number(process.env.REFRESH_TOKEN_TTL_DAYS ?? 30),
  webOrigin: process.env.WEB_ORIGIN ?? 'http://localhost:3000',
  analyticsUrl: process.env.ANALYTICS_URL ?? 'http://localhost:8000',
};
