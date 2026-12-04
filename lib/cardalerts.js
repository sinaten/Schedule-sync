// Bell on every issue card: something changed on the card (a parcel changed status, arrived, or the place its number came from was removed).
let ready;
export async function alertsDb(sql) {
  ready ??= (async () => {
    await sql`create table if not exists card_alerts(id serial primary key, job text not null, element_id text not null, kind text, text text not null, at timestamptz default now())`;
    await sql`create table if not exists card_alert_reads(username text not null, alert_id int not null, primary key(username, alert_id))`;
  })();
  await ready;
}
export async function cardAlert(sql, job, element, kind, text) {
  try {
    if (!job || !element || !text) return;
    await alertsDb(sql);
    const [d] = await sql`select 1 as x from card_alerts where job = ${job} and element_id = ${element} and text = ${text} and at > now() - interval '12 hours'`;
    if (!d) await sql`insert into card_alerts(job, element_id, kind, text) values(${job}, ${element}, ${kind || ''}, ${String(text).slice(0, 300)})`;
  } catch (e) { /* never block the caller */ }
}
