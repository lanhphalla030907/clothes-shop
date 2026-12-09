import { Panel, PanelHeader } from '@/components/account/PageHeader'
import { DefinitionRow } from '@/components/account/Bits'
import { Skeleton } from '@/components/account/Skeleton'
import { useAuth } from '@/features/auth/useAuth'

const formatDate = (value: string | null | undefined): string => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

const formatDateTime = (value: string | null | undefined): string => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function AccountInformation() {
  const { user, isInitializing } = useAuth()

  return (
    <Panel>
      <PanelHeader
        title="Account information"
        hint="Read-only account details from your authenticated session."
      />
      <dl className="px-5 py-4 sm:px-6 sm:py-5">
        <DefinitionRow label="Account ID">
          {!isInitializing && user ? (
            <span className="font-mono text-[12px] break-all">{user.id}</span>
          ) : (
            <Skeleton className="h-3 w-56" />
          )}
        </DefinitionRow>
        <DefinitionRow label="Email">
          {!isInitializing && user ? user.email : <Skeleton className="h-3 w-44" />}
        </DefinitionRow>
        <DefinitionRow label="Role">
          {!isInitializing && user ? user.role : <Skeleton className="h-3 w-20" />}
        </DefinitionRow>
        <DefinitionRow label="Status">
          {!isInitializing && user ? user.status : <Skeleton className="h-3 w-20" />}
        </DefinitionRow>
        <DefinitionRow label="Email verified">
          {!isInitializing && user ? (user.emailVerifiedAt ? formatDateTime(user.emailVerifiedAt) : 'Not verified') : <Skeleton className="h-3 w-28" />}
        </DefinitionRow>
        <DefinitionRow label="Last login">
          {!isInitializing && user ? formatDateTime(user.lastLoginAt) : <Skeleton className="h-3 w-32" />}
        </DefinitionRow>
        <DefinitionRow label="Member since">
          {!isInitializing && user ? formatDate(user.createdAt) : <Skeleton className="h-3 w-28" />}
        </DefinitionRow>
      </dl>
    </Panel>
  )
}
