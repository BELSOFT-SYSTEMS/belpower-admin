import { redirect } from 'next/navigation';

export default function MeterRequestsPage() {
  redirect('/command-center/check-meter?tab=requests');
}
