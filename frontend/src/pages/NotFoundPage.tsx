import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { EmptyState } from '../components/ui/DataState';

export default function NotFoundPage() {
  return (
    <EmptyState icon={Compass} title="This page does not exist" hint="The address may have changed."
      action={<Link to="/dashboard" className="text-sm font-bold text-brand hover:underline">Back to the dashboard</Link>} />
  );
}
