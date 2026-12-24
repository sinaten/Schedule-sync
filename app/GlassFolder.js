import { appInfo } from '../lib/appid';

// The folder picture of the Photos & Videos pages. In the app versions (APP_ID set) the folder itself is frosted glass in the app's own colour; the old full site keeps the yellow folder.
const PATH = 'M2 8a4 4 0 0 1 4-4h16l6 6h30a4 4 0 0 1 4 4v30a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4z';
export default function GlassFolder() {
  if (!appInfo()) return <svg width="72" height="58" viewBox="0 0 64 52" aria-hidden="true"><path d={PATH} fill="#F2B63A" /></svg>;
  return (
    <div className="gf" aria-hidden="true">
      <div className="gl" />
      <svg viewBox="0 0 64 52" className="ol"><path d={PATH} fill="none" strokeWidth="1.1" /><path d="M3 17h58" strokeWidth=".8" /></svg>
    </div>
  );
}
