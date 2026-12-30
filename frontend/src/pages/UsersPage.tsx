import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, UserCheck, UserX, Users } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, PageHeader } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataState, EmptyState } from '../components/ui/DataState';
import { FormModal } from '../components/ui/FormModal';
import { SearchInput, Select, Toolbar } from '../components/ui/Input';
import { Table, type Column } from '../components/ui/Table';
import { passwordRule, type Field } from '../components/ui/form';
import { api } from '../lib/api';
import { formatDateTime, initials, titleCase } from '../lib/format';
import type { Account, Profile, Role } from '../lib/types';

const roles: Role[] = ['ADMIN', 'MANAGER', 'EMPLOYEE'];

const createFields: Field[] = [
  { name: 'fullName', label: 'Full name', required: true, maxLength: 100, full: true },
  { name: 'email', label: 'Email', type: 'email', required: true, maxLength: 150, full: true },
  { name: 'password', label: 'Temporary password', type: 'password', required: true, ...passwordRule },
  {
    name: 'role', label: 'Role', type: 'select', required: true,
    options: roles.map((role) => ({ value: role, label: titleCase(role) })),
  },
];

interface Person {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  active: boolean;
  jobTitle: string | null;
  department: string | null;
  lastLoginAt: string | null;
}

/** Admins manage sign-in accounts. Managers get a read-only staff directory. */
export default function UsersPage() {
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole('ADMIN');
  const profiles = useQuery({ queryKey: ['users'], queryFn: () => api<Profile[]>('/api/users') });
  const accounts = useQuery({
    queryKey: ['accounts'],
    queryFn: () => api<Account[]>('/api/auth/accounts'),
    enabled: isAdmin,
  });
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [changingRole, setChangingRole] = useState<{ person: Person; role: Role } | null>(null);
  const [changingStatus, setChangingStatus] = useState<Person | null>(null);

  // The account is the source of truth for access; the profile adds job details.
  const details = new Map(profiles.data?.map((profile) => [profile.email, profile]));
  const source = isAdmin ? accounts : profiles;
  const people: Person[] | undefined = source.data?.map((entry) => ({
    id: entry.id,
    fullName: entry.fullName,
    email: entry.email,
    role: entry.role,
    active: entry.active,
    jobTitle: details.get(entry.email)?.jobTitle ?? null,
    department: details.get(entry.email)?.department ?? null,
    lastLoginAt: 'lastLoginAt' in entry ? entry.lastLoginAt : null,
  }));

  // Only the admin list knows the last sign in; an account never used and not active is a new request.
  const awaitingApproval = (person: Person) => isAdmin && !person.active && !person.lastLoginAt;

  const matches = (person: Person) =>
    `${person.fullName} ${person.email} ${person.department ?? ''} ${person.jobTitle ?? ''}`
      .toLowerCase().includes(search.trim().toLowerCase());

  const columns: Column<Person>[] = [
    {
      header: 'Name',
      cell: (person) => (
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand">
            {initials(person.fullName)}
          </span>
          <span className="min-w-0">
            <span className="block font-semibold">
              {person.fullName}
              {person.email === user?.email && <span className="ml-1.5 text-xs text-muted">(you)</span>}
            </span>
            <span className="block text-xs text-muted">{person.email}</span>
          </span>
        </div>
      ),
    },
    {
      header: 'Job',
      className: 'hidden md:table-cell',
      cell: (person) => (
        <>
          <span className="block">{person.jobTitle || '—'}</span>
          <span className="block text-xs text-muted">{person.department}</span>
        </>
      ),
    },
    {
      header: 'Role',
      cell: (person) =>
        isAdmin && person.email !== user?.email ? (
          <Select aria-label={`Role of ${person.fullName}`} value={person.role}
            onChange={(e) => setChangingRole({ person, role: e.target.value as Role })}>
            {roles.map((role) => <option key={role} value={role}>{titleCase(role)}</option>)}
          </Select>
        ) : (
          <Badge tone={person.role === 'ADMIN' ? 'brand' : person.role === 'MANAGER' ? 'info' : 'neutral'}>
            {titleCase(person.role)}
          </Badge>
        ),
    },
    {
      header: 'Status',
      cell: (person) => {
        if (person.active) return <Badge tone="good">Active</Badge>;
        return awaitingApproval(person) ? <Badge tone="warn">Awaiting approval</Badge> : <Badge tone="bad">Disabled</Badge>;
      },
    },
  ];
  if (isAdmin) {
    columns.push(
      {
        header: 'Last sign in',
        className: 'hidden xl:table-cell',
        cell: (person) => <span className="whitespace-nowrap text-muted">{formatDateTime(person.lastLoginAt)}</span>,
      },
      {
        header: '',
        align: 'right',
        cell: (person) =>
          person.email !== user?.email && (
            <Button variant="ghost" size="sm" icon={person.active ? UserX : UserCheck}
              onClick={() => setChangingStatus(person)}>
              {person.active ? 'Disable' : awaitingApproval(person) ? 'Approve' : 'Enable'}
            </Button>
          ),
      },
    );
  }

  return (
    <>
      <PageHeader title="Team"
        description={isAdmin ? 'Who can sign in, and what each person may do.' : 'Everyone working in your warehouses.'}
        actions={isAdmin && <Button icon={Plus} onClick={() => setCreating(true)}>Add person</Button>} />
      <Card>
        <Toolbar>
          <SearchInput placeholder="Search people" value={search} onChange={(e) => setSearch(e.target.value)} />
        </Toolbar>
        <div className="px-2 pb-2">
          <DataState query={{ ...source, data: people }} isEmpty={(list) => !list.some(matches)}
            empty={<EmptyState icon={Users} title="No one matches that search" />}>
            {(list) => <Table columns={columns} rows={list.filter(matches)} rowKey={(person) => person.id} />}
          </DataState>
        </div>
      </Card>

      {creating && (
        <FormModal
          title="Add person"
          description="Share the temporary password with them and ask them to change it."
          fields={createFields}
          initial={{ role: 'EMPLOYEE' }}
          submitLabel="Create account"
          successMessage="Account created"
          onClose={() => setCreating(false)}
          onSubmit={(values) => api('/api/auth/accounts', { method: 'POST', body: values })}
        />
      )}
      {changingRole && (
        <ConfirmDialog
          title={`Make ${changingRole.person.fullName} ${titleCase(changingRole.role)}?`}
          message="They will be signed out and get the new permissions at their next sign in."
          confirmLabel="Change role"
          successMessage="Role changed"
          onClose={() => setChangingRole(null)}
          onConfirm={() => api(`/api/auth/accounts/${changingRole.person.id}/role`, {
            method: 'PATCH', body: { role: changingRole.role },
          })}
        />
      )}
      {changingStatus && (
        <ConfirmDialog
          title={`${changingStatus.active ? 'Disable' : 'Enable'} ${changingStatus.fullName}?`}
          message={changingStatus.active
            ? 'They will not be able to sign in until the account is enabled again.'
            : 'They will be able to sign in again.'}
          confirmLabel={changingStatus.active ? 'Disable account' : 'Enable account'}
          danger={changingStatus.active}
          successMessage={changingStatus.active ? 'Account disabled' : 'Account enabled'}
          onClose={() => setChangingStatus(null)}
          onConfirm={() => api(`/api/auth/accounts/${changingStatus.id}/status`, {
            method: 'PATCH', body: { active: !changingStatus.active },
          })}
        />
      )}
    </>
  );
}
