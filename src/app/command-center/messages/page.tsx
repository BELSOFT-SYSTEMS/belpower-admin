'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { getDefaultAdminPath } from '@/utils/adminNavAccess';

export default function MessagesPage() {
  const router = useRouter();
  const { admin } = useAdminAuth();

  useEffect(() => {
    router.replace(getDefaultAdminPath(admin));
  }, [admin, router]);

  return (
    <div className="flex items-center justify-center min-h-[40vh]">
      <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
    </div>
  );
}
