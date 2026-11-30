import { currentUser, isAdmin } from '../../../../lib/user';
import { db } from '../../../../lib/db';
import { issueKey, cleanIssueFormat, issueLabel, getIdFormat, ISSUE_PARTS } from '../../../../lib/ids';
export const dynamic = 'force-dynamic';

const no = () => Response.json({ error: 'Admins only' }, { status: 403 });
// Admins only. GET = the issue card number format (+ a sample for ?job=). PUT = save it. The stored card numbers never change: only the label shown.
export async function GET(req) {
  if (!isAdmin(await currentUser())) return no();
  const sql = await db();
  const [r] = await sql`select value from settings where key = ${issueKey}`;
  const format = cleanIssueFormat(r && r.value);
  const job = new URL(req.url).searchParams.get('job') || '';
  const idf = await getIdFormat(sql);
  return Response.json({ format, parts: ISSUE_PARTS, sample: issueLabel(format, idf.codes, job, 12) });
}
export async function PUT(req) {
  if (!isAdmin(await currentUser())) return no();
  const b = await req.json().catch(() => ({}));
  const f = cleanIssueFormat(b && b.format);
  const sql = await db();
  await sql`insert into settings(key, value) values(${issueKey}, ${JSON.stringify(f)}::jsonb) on conflict (key) do update set value = excluded.value`;
  const idf = await getIdFormat(sql);
  return Response.json({ ok: true, format: f, sample: issueLabel(f, idf.codes, String((b && b.job) || ''), 12) });
}
