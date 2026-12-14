import { Outlet } from 'react-router-dom';
import { AppLayout } from '../components/layouts/AppLayout';

export function AppShell() {
  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  );
}
