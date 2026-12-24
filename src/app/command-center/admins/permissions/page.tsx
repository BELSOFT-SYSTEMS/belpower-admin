'use client';

import Link from 'next/link';
import { FaArrowLeft } from 'react-icons/fa';
import '@/styles/adminAdmins.css';
import '@/styles/adminUsers.css';
import '@/styles/adminShared.css';
import { AdminManagementGate } from '@/components/admin/admins/AdminManagementGate';
import { AdminPermissionsMatrixView } from '@/components/admin/admins/AdminPermissionsMatrixView';

export default function AdminPermissionsMatrixPage() {
  return (
    <AdminManagementGate>
      <div className="admins_page">
        <Link href="/command-center/admins" className="receipt_back">
          <FaArrowLeft /> Back to admins
        </Link>
        <h1>Permissions matrix</h1>
        <p className="page_subtitle">
          Default permissions granted to each staff role. Individual staff accounts can still have
          extra keys assigned on their profile.
        </p>
        <section className="admin_panel_card">
          <AdminPermissionsMatrixView />
        </section>
      </div>
    </AdminManagementGate>
  );
}
