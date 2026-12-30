import { db } from '../../../lib/db';
import { currentUser, isAdmin } from '../../../lib/user';
// IMVG Panel 2 shared scenarios (Version 6), stored in the site's own settings table. Reading needs a signed-in user; writing needs an admin.
export const dynamic = 'force-dynamic';
const KEY = 'imvg-scenarios:4571-main';
const answer = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie' } });
async function readStore(sql) {
  const [r] = await sql`select value from settings where key = ${KEY}`;
  const v = r && r.value;
  if (v && Number.isSafeInteger(v.revision) && Array.isArray(v.scenarios)) return v;
  return { revision: 0, scenarios: [] };
}
function validate(v){
 if(!v||![3,5,10,11,12,13,20,21,22,33].includes(v.sheet)||typeof v.id!=='string'||!/^[a-z0-9-]{8,64}$/i.test(v.id)||typeof v.name!=='string'||!v.name.trim()||v.name.length>54)return
 if(v.name.trim().toLowerCase()==='original'||!v.states||typeof v.states!=='object'||Array.isArray(v.states)||Object.keys(v.states).length>4096)return
 const states={}
 for(const [key,x] of Object.entries(v.states)){
  if(!/^(?:wire\/[a-zA-Z0-9_.-]{1,100}|part\/[a-zA-Z0-9._~%()!*'-]{1,300}|pdf\/(?:3|5|10|11|12|13|20|21|22|33)\/[LPB]?\d{1,7})$/.test(key))return
  if(key.startsWith('pdf/')&&key.split('/')[1]!==String(v.sheet))return
  if(!x||!['','on','off','open'].includes(x.state)||!['','AC','DC'].includes(x.supply)||typeof x.note!=='string'||x.note.length>140)return
  if(x.volts!==null&&(!Number.isFinite(x.volts)||x.volts<0||x.volts>1000000))return
  if(x.amps!=null&&(!Number.isFinite(x.amps)||Math.abs(x.amps)>1000000))return
  if((!x.state&&x.volts!==null)||(['off','open'].includes(x.state)&&x.supply)||(x.state==='open'&&x.volts!==null)||(x.state==='off'&&x.volts)||(x.state==='on'&&x.volts===0))return
  states[key]={state:x.state,volts:x.volts,amps:x.amps??null,supply:x.supply,note:x.note.trim()}
 }
 return {id:v.id,sheet:v.sheet,name:v.name.trim(),states}
}
export async function GET() {
  try {
    const u = await currentUser();
    if (!u) return answer({ error: 'Sign in required' }, 401);
    const sql = await db();
    return answer({ ...(await readStore(sql)), admin: isAdmin(u) });
  } catch { return answer({ error: 'Scenarios unavailable' }, 503); }
}
export async function PUT(req) {
  try {
    const u = await currentUser();
    if (!isAdmin(u)) return answer({ error: 'Admin required' }, 403);
    const org = req.headers.get('origin');
    if (org && new URL(req.url).origin !== org) return answer({}, 403);
    if (!/^application\/json\b/i.test(req.headers.get('content-type') || '')) return answer({}, 415);
    const text = await req.text();
    if (text.length > 1500000) return answer({}, 413);
    let body; try { body = JSON.parse(text); } catch { return answer({}, 400); }
    const row = validate(body && body.scenario);
    if (!row || !Number.isSafeInteger(body.revision)) return answer({}, 400);
    const sql = await db();
    const data = await readStore(sql);
    if (body.revision !== data.revision || data.scenarios.some((x) => x.id !== row.id && x.sheet === row.sheet && x.name.toLowerCase() === row.name.toLowerCase())) return answer({}, 409);
    const k = data.scenarios.findIndex((x) => x.id === row.id);
    if (k >= 0 && data.scenarios[k].sheet !== row.sheet) return answer({}, 409);
    if (k >= 0) data.scenarios[k] = row; else data.scenarios.push(row);
    const next = { revision: data.revision + 1, scenarios: data.scenarios };
    let ok;
    if (data.revision === 0) {
      ok = await sql`insert into settings(key, value) values(${KEY}, ${JSON.stringify(next)}::jsonb) on conflict (key) do nothing returning key`;
    } else {
      ok = await sql`update settings set value = ${JSON.stringify(next)}::jsonb where key = ${KEY} and (value->>'revision')::int = ${data.revision} returning key`;
    }
    if (!ok.length) return answer({}, 409);
    return answer({ ...next, admin: true });
  } catch { return answer({ error: 'Save unavailable' }, 503); }
}
