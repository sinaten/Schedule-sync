import crypto from 'crypto';
// Admin-only readable copy of a password the admin set (encrypted with the site secrets, so the database alone does not reveal it).
const key = () => crypto.createHash('sha256').update('pwvault|' + (process.env.SESSION_SECRET || '') + '|' + (process.env.ADMIN_PASSWORD || '') + '|' + (process.env.API_KEY || '')).digest();
export function sealPw(text) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const ct = Buffer.concat([c.update(String(text), 'utf8'), c.final()]);
  return { iv: iv.toString('base64'), ct: ct.toString('base64'), tag: c.getAuthTag().toString('base64'), at: new Date().toISOString() };
}
export function openPw(v) {
  try {
    const d = crypto.createDecipheriv('aes-256-gcm', key(), Buffer.from(v.iv, 'base64'));
    d.setAuthTag(Buffer.from(v.tag, 'base64'));
    return Buffer.concat([d.update(Buffer.from(v.ct, 'base64')), d.final()]).toString('utf8');
  } catch { return null; }
}
