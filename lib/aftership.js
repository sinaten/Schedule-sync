// AfterShip tracking (read only): registers a tracking number, then reads its status. No tokens, no Claude. The key is AFTERSHIP_API_KEY in Vercel (never typed in the site or the chat).
const BASE = 'https://api.aftership.com/tracking/2026-07';
const H = () => ({ 'as-api-key': process.env.AFTERSHIP_API_KEY || '', 'content-type': 'application/json' });
// AfterShip tag -> the five statuses the site shows
const MAP = { Pending: 'created', InfoReceived: 'created', InTransit: 'transit', AvailableForPickup: 'out', OutForDelivery: 'out', Delivered: 'delivered', AttemptFail: 'delayed', Exception: 'delayed', Expired: 'delayed' };
const SLUG = { UPS: 'ups', FedEx: 'fedex', USPS: 'usps', DHL: 'dhl', Amazon: 'amazon-logistics', OnTrac: 'ontrac' };
const pick = (j) => (j && j.data && (j.data.tracking || (Array.isArray(j.data.trackings) ? j.data.trackings[0] : null) || (j.data.id ? j.data : null))) || null;
const short = (v, n) => (v == null || v === '' ? null : String(v).slice(0, n));

// The carrier's own scans, oldest first: [{ m: what it says, p: place, at: 'YYYY-MM-DD', tag }] (last 12)
function stepsOf(cps) {
  const out = [];
  for (const c of cps) {
    const m = short(c.message || c.subtag_message || c.tag, 90);
    if (!m) continue;
    const p = short([c.city || c.location, c.state].filter(Boolean).join(', '), 60);
    const at = c.checkpoint_time ? String(c.checkpoint_time).slice(0, 10) : null;
    const prev = out[out.length - 1];
    if (prev && prev.m === m && prev.p === p && prev.ts === (c.checkpoint_time ? String(c.checkpoint_time).slice(0, 19) : null)) continue;
    out.push({ m, p, at, ts: c.checkpoint_time ? String(c.checkpoint_time).slice(0, 19) : null, tag: short(c.tag, 24) });
  }
  return out.slice(-30);
}
function shape(t) {
  const status = MAP[t.tag];
  if (!status) return { ok: true, found: false };
  const cps = Array.isArray(t.checkpoints) ? t.checkpoints : [];
  const last = cps.length ? cps[cps.length - 1] : null;
  const place = last ? [last.city || last.location, last.state].filter(Boolean).join(', ') : '';
  const when = last && last.checkpoint_time ? String(last.checkpoint_time).slice(0, 10) : '';
  const eta = (t.courier_estimated_delivery_date && (t.courier_estimated_delivery_date.estimated_delivery_date || t.courier_estimated_delivery_date.estimated_delivery_date_max)) || (t.latest_estimated_delivery && (t.latest_estimated_delivery.datetime || t.latest_estimated_delivery.estimated_date)) || t.expected_delivery || null;
  return { ok: true, found: true, steps: stepsOf(cps), status, carrier: short(t.slug && String(t.slug).replace(/-/g, ' ').toUpperCase(), 20), eta: short(eta && String(eta).slice(0, 25), 30), last_scan: short([place, when].filter(Boolean).join(' · ') || t.subtag_message || t.tag, 120) };
}

export async function aftershipLookup(tracking, carrier) {
  if (!process.env.AFTERSHIP_API_KEY) return { ok: false, reason: 'nokey' };
  const find = async () => {
    const r = await fetch(BASE + '/trackings?tracking_numbers=' + encodeURIComponent(tracking), { headers: H(), cache: 'no-store' });
    if (r.status === 401 || r.status === 403) return { bad: true };
    if (!r.ok) return { err: r.status };
    return { t: pick(await r.json().catch(() => null)) };
  };
  try {
    let f = await find();
    if (f.bad) return { ok: false, reason: 'badkey' };
    if (f.err) return { ok: false, reason: f.err === 429 ? 'limit' : 'error' };
    if (!f.t) {
      const body = { tracking_number: tracking };
      if (SLUG[carrier]) body.slug = SLUG[carrier];
      const c = await fetch(BASE + '/trackings', { method: 'POST', headers: H(), body: JSON.stringify(body) });
      if (c.status === 401 || c.status === 403) return { ok: false, reason: 'badkey' };
      if (c.status === 429) return { ok: false, reason: 'limit' };
      if (c.status === 402) return { ok: false, reason: 'limit' };
      const cj = await c.json().catch(() => null);
      f = c.ok ? { t: pick(cj) } : (cj && cj.meta && cj.meta.code === 4003) ? await find() : { err: c.status };
      if (f.err) return { ok: false, reason: 'error' };
    }
    return f.t ? shape(f.t) : { ok: true, found: false };
  } catch (e) { return { ok: false, reason: 'error' }; }
}

// Admin Test: checks the key without registering anything.
export async function aftershipTest() {
  if (!process.env.AFTERSHIP_API_KEY) return { ok: false, error: 'AFTERSHIP_API_KEY is not set in Vercel.' };
  try {
    const r = await fetch(BASE + '/trackings?limit=1', { headers: H(), cache: 'no-store' });
    if (r.status === 401 || r.status === 403) return { ok: false, error: 'AfterShip refused the key.' };
    if (!r.ok) return { ok: false, error: 'AfterShip answered ' + r.status + '.' };
    return { ok: true };
  } catch (e) { return { ok: false, error: 'No answer from AfterShip.' }; }
}
