'use client';
import { useEffect, useState } from 'react';
import Users from './Users';
import ProjectHub from './ProjectHub';
import ApiTab from './ApiTab';
import DataMapping from './DataMapping';
import Settings from './Settings';
import MediaRules from './MediaRules';
import Analysis from './Analysis';
import AccessRules from './AccessRules';
import UserAccess from './UserAccess';
import HistoryRules from './HistoryRules';
import UserManage from './UserManage';
import ColourRules from './ColourRules';
import FadeSettings from './FadeSettings';
import CamQrTable from './CamQrTable';
import IdFormat from './IdFormat';
import AiGuide from './AiGuide';
import AiAdmin from './AiAdmin';
import Followers from './Followers';
import BoxTab from './BoxTab';
import Maintenance from './Maintenance';
import ModelLibrary from './ModelLibrary';

export default function AdminTabs({ initialTab, media }) {
  const [tab, setTab] = useState(['users', 'projects', 'datamap', 'media', 'analysis', 'manage', 'settings', 'ai', 'followers', 'box', 'maint', 'models'].includes(initialTab) ? initialTab : initialTab === 'workflow' ? 'ai' : 'users');
  const [idn, setIdn] = useState(0);
  const [dead, setDead] = useState(0);
  useEffect(() => { fetch('/api/parcels?count=1', { cache: 'no-store' }).then((r) => r.json()).then((j) => setDead(j.count || 0)).catch(() => {}); }, []);
  useEffect(() => { fetch('/api/admin/id-catalog?count=1', { cache: 'no-store' }).then((r) => r.json()).then((j) => setIdn(j.pending || 0)).catch(() => {}); }, []);
  const t = (k, label) => (
    <button type="button" onClick={() => { setTab(k); try { history.replaceState(null, '', '/admin?tab=' + k); } catch (e) {} }} aria-pressed={tab === k} style={{ padding: '9px 20px', fontSize: 15, fontWeight: 600, borderRadius: 22, border: '1px solid #cfd8dc', background: tab === k ? '#16262e' : '#fff', color: tab === k ? '#fff' : '#16262e', cursor: 'pointer' }}>{label}</button>
  );
  return (
    <>
      <div style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>{t('users', 'Users')}{t('projects', 'Projects')}{t('datamap', idn > 0 ? <>Data mapping <span style={{ background: '#d64545', color: '#fff', borderRadius: 999, fontSize: 12, padding: '1px 7px', marginLeft: 4 }}>{idn}</span></> : 'Data mapping')}{t('media', 'Photos & videos')}{t('analysis', 'Analysis')}{t('manage', 'User manage')}{t('settings', 'Settings')}{t('ai', 'AI')}{t('maint', 'Maintenance')}{t('models', 'Model library')}{t('api', 'API')}{t('followers', 'Followers')}{t('box', dead > 0 ? <>Box <span style={{ background: '#d64545', color: '#fff', borderRadius: 999, fontSize: 12, padding: '1px 7px', marginLeft: 4 }}>{dead}</span></> : 'Box')}</div>
      {tab === 'users' ? <Users /> : tab === 'projects' ? <ProjectHub /> : tab === 'datamap' ? <><DataMapping /><IdFormat /></> : tab === 'media' ? media : tab === 'analysis' ? <Analysis /> : tab === 'manage' ? <UserManage /> : tab === 'ai' ? <AiAdmin /> : tab === 'maint' ? <Maintenance /> : tab === 'models' ? <ModelLibrary /> : tab === 'api' ? <ApiTab /> : tab === 'followers' ? <Followers /> : tab === 'box' ? <BoxTab /> : <><Settings /><CamQrTable /><ColourRules /><FadeSettings /><div style={{ marginTop: 28 }}><MediaRules /></div><p className="muted" style={{ fontSize: 13, margin: '10px 0' }}>Photo distance (green / orange) moved to AI {'\u203a'} Agents {'\u203a'} Eyes of Sina {'\u203a'} Location Guard.</p><AccessRules /><UserAccess /><HistoryRules /></>}
    </>
  );
}
