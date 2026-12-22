import LoginForm from './LoginForm';
import LoginOld from './LoginOld';
import { appInfo } from '../../lib/appid';

const SUB = { field: 'Field · tools for technicians and inspectors', office: 'Office · update project data', supply: 'Purchasing and logistics', care: 'Maintenance and training', safety: 'Site safety', ai: 'Artificial intelligence' };

export default function Login() {
  const ap = appInfo();
  if (!ap) return <LoginOld />; // the original full site keeps its original sign-in page
  return <LoginForm id={ap ? ap.id : ''} name={ap ? ap.name : ''} sub={ap ? SUB[ap.id] : ''} color={ap ? ap.color : ''} />;
}
