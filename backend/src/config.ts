const appOrigin = new URL(process.env.APP_ORIGIN ?? process.env.RENDER_EXTERNAL_URL ?? 'http://127.0.0.1:5173');
const local = ['localhost', '127.0.0.1', '[::1]'].includes(appOrigin.hostname);

if (
  appOrigin.href !== `${appOrigin.origin}/` ||
  (appOrigin.protocol !== 'https:' && !(local && appOrigin.protocol === 'http:'))
) {
  throw new Error('APP_ORIGIN deve conter a origem HTTPS ou um endereço HTTP de loopback.');
}

function secret(name: string): string {
  const value = process.env[name];
  if (!value || Buffer.byteLength(value) < 32 || value.startsWith('GERE_')) {
    throw new Error(`${name} deve conter um segredo próprio de pelo menos 32 bytes.`);
  }
  return value;
}

const jwtSecret = secret('JWT_SECRET');
const csrfSecret = secret('CSRF_SECRET');
if (jwtSecret === csrfSecret) throw new Error('JWT_SECRET e CSRF_SECRET precisam ser distintos.');

export const config = {
  origin: appOrigin.origin,
  local,
  secureCookies: appOrigin.protocol === 'https:',
  jwtSecret,
  csrfSecret,
  jwtIssuer: 'lista-facil',
  jwtAudience: 'lista-facil-web',
  tokenDuration: 15 * 60,
};
