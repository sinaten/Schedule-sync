// A Maintenance slot (Library-<Item>-<n>) made from a project reads the colours, rules and part values of that project directly,
// so it always looks exactly like the project. The pointer is the setting jobalias:<slot>.
export async function realJob(sql, job) {
  if (!/^Library-/.test(job || '')) return job;
  try { const [r] = await sql`select value from settings where key = ${'jobalias:' + job}`; if (r && r.value && r.value.job) return String(r.value.job); } catch (e) { /* no alias */ }
  return job;
}
