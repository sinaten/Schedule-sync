import Frame from './Frame';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Maintenance', robots: { index: false, follow: false } };
export default function Page({ searchParams }) { return <Frame id={String(searchParams.id || '')} start={parseInt(searchParams.step, 10) || 1} />; }
