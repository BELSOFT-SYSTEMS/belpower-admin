'use client';

import Link from 'next/link';
import { FaArrowLeft } from 'react-icons/fa';
import '@/styles/adminAdmins.css';
import '@/styles/adminUsers.css';
import '@/styles/adminShared.css';
import { AdminManagementGate } from '@/components/admin/admins/AdminManagementGate';
import { AdminSessionsPanel } from '@/components/admin/admins/AdminSessionsPanel';
import { useAdminAuth } from '@/context/AdminAuthContext';

export default function AdminOwnSessionsPage() {
  const { admin } = useAdminAuth();

  return (
    <AdminManagementGate>
      <div className="admins_page">
        <Link href="/command-center/admins" className="receipt_back">
          <FaArrowLeft /> Back to admins
        </Link>
        <h1>Staff sessions</h1>
        <p className="page_subtitle">
          Review your active command center sessions. Open a staff profile to inspect another
          account.
        </p>
        <section className="admin_panel_card">
          <AdminSessionsPanel adminId={admin?.id} title="Your active sessions" />
        </section>
      </div>
    </AdminManagementGate>
  );
}
