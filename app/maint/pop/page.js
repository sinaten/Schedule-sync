import Pop from './Pop';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Maintenance element', robots: { index: false, follow: false } };
export default function Page({ searchParams }) { return <Pop job={String(searchParams.job || '')} el={String(searchParams.el || '')} an={String(searchParams.an || '')} mode={String(searchParams.mode || 'rotate')} cam={String(searchParams.cam || '')} />; }
