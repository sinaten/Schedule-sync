'use client';
import { useState } from 'react';
import AiGuide from './AiGuide';
import AiTemplates from './AiTemplates';
import Workflow from './Workflow';
import AiAgents from './AiAgents';
import AiChats from './AiChats';
import AiMaintDuties from './AiMaintDuties';

// Admin > AI as accordions. The existing AI guide moves inside "Guide" unchanged; "Templates" is new.
const BOX = { border: '1px solid #e6eaed', borderRadius: 12, background: '#fff', marginBottom: 10, overflow: 'hidden' };
const HD = { display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '13px 14px', border: 0, background: 'none', font: 'inherit', fontSize: 16, fontWeight: 600, color: '#16262e', cursor: 'pointer', textAlign: 'left' };
export default function AiAdmin() {
  const [o, setO] = useState({ guide: true, templates: false, workflow: false, agents: false, chats: false, maint: false });
  const sec = (k, label, body) => (
    <div style={BOX}>
      <button type="button" style={HD} aria-expanded={!!o[k]} onClick={() => setO((x) => ({ ...x, [k]: !x[k] }))}>{label}
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7a8a92" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginLeft: 'auto', transform: o[k] ? 'rotate(180deg)' : 'none' }} aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {o[k] && <div style={{ padding: '0 14px 14px' }}>{body}</div>}
    </div>
  );
  return <div>{sec('guide', 'Guide', <AiGuide />)}{sec('templates', 'Templates', <AiTemplates />)}{sec('workflow', 'Workflow', <Workflow />)}{sec('agents', 'Agents', <AiAgents />)}{sec('chats', 'Chats', <AiChats />)}{sec('maint', 'Sina AI Maint', <AiMaintDuties />)}</div>;
}
