import { db } from './db';
// Sina conversations kept on the server, one line at a time (text only). A conversation (sid) is tied to its issue card when the card is saved.
let ready;
export async function chatsDb() {
  const sql = await db();
  ready ??= (async () => {
    await sql`create table if not exists ai_chats(id serial primary key, sid text not null, username text, job text, role text not null, content text not null, issue_el text, issue_card text, created_at timestamptz default now())`;
    await sql`create index if not exists ai_chats_sid on ai_chats(sid)`;
  })();
  await ready;
  return sql;
}
