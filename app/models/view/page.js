import { notFound } from 'next/navigation';
import { currentUser, isAdmin } from '../../../lib/user';
import Viewer3D from '../../Viewer3D';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Model', robots: { index: false, follow: false } };

// Admin only: one model on its own page (the "Temp tab" button in Admin > Model library). Nothing is saved here.
export default async function Page({ searchParams }) {
  if (!isAdmin(await currentUser())) notFound();
  const job = String(searchParams.job || '');
  if (!job) notFound();
  return <div style={{ padding: 12 }}><div style={{ fontWeight: 600, marginBottom: 8 }}>{job}</div><Viewer3D key={job} job={job} /></div>;
}
