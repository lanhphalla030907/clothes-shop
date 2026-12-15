import { useEffect, useState } from 'react'
import { RefreshCw, ShieldCheck, X } from 'lucide-react'
import { Action } from '@/components/ui/Action'
import { Modal } from '@/components/account/Modal'
import { FormError, SelectField, TextField } from '@/components/account/Field'
import { EmptyState, ErrorState } from '@/components/account/States'
import { Skeleton } from '@/components/account/Skeleton'
import { useFeedback } from '@/context/feedbackContext'
import { changeUserRole, changeUserStatus, fetchAdminUsers } from './api'
import { useAsyncResource } from '@/hooks/useAsyncResource'
import { useMutation } from '@/hooks/useMutation'
import { toUserMessage } from '@/lib/api/errors'
import type { AdminUserRecord, AssignableUserRole } from '@/types/api'

const PAGE_SIZE = 10
const SEARCH_DEBOUNCE_MS = 350

const ROLE_OPTIONS: { value: AssignableUserRole; label: string }[] = [
  { value: 'CUSTOMER', label: 'USER' },
  { value: 'CASHIER', label: 'CASHIER' },
  { value: 'ADMIN', label: 'ADMIN' },
  { value: 'DELIVERY_STAFF', label: 'DELIVERY STAFF' },
]

const ROLE_LABELS: Record<AdminUserRecord['role'], string> = {
  CUSTOMER: 'USER',
  ADMIN: 'ADMIN',
  CASHIER: 'CASHIER',
  DELIVERY_MANAGER: 'DELIVERY MANAGER',
  DELIVERY_STAFF: 'DELIVERY STAFF',
}

const ROLE_FILTER_OPTIONS: {
  value: '' | AdminUserRecord['role']
  label: string
}[] = [
  { value: '', label: 'All roles' },
  { value: 'CUSTOMER', label: 'USER' },
  { value: 'ADMIN', label: 'ADMIN' },
  { value: 'CASHIER', label: 'CASHIER' },
  { value: 'DELIVERY_MANAGER', label: 'DELIVERY MANAGER' },
  { value: 'DELIVERY_STAFF', label: 'DELIVERY STAFF' },
]

const isAssignableRole = (
  role: AdminUserRecord['role'],
): role is AssignableUserRole =>
  role === 'CUSTOMER' ||
  role === 'ADMIN' ||
  role === 'CASHIER' ||
  role === 'DELIVERY_STAFF'

export default function UserRolesManagement() {
  const { showFeedback, confirmFeedback } = useFeedback()
  const [page, setPage] = useState(1)
  const [searchDraft, setSearchDraft] = useState('')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<'' | AdminUserRecord['role']>('')

  useEffect(() => {
    const timeout = setTimeout(() => {
      setSearch(searchDraft.trim())
      setPage(1)
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timeout)
  }, [searchDraft])

  const users = useAsyncResource(
    (signal) =>
      fetchAdminUsers(
        {
          page,
          limit: PAGE_SIZE,
          ...(roleFilter === '' ? {} : { role: roleFilter }),
          ...(search === '' ? {} : { search }),
        },
        signal,
      ),
    [page, roleFilter, search],
  )

  const [roleTarget, setRoleTarget] = useState<AdminUserRecord | null>(null)
  const [selectedRole, setSelectedRole] = useState<AssignableUserRole>('CUSTOMER')

  const roleMutation = useMutation(changeUserRole, {
    onSuccess: (user) => {
      users.refetch()
      setRoleTarget(null)
      showFeedback({
        type: 'success',
        title: 'Role updated',
        message: `${user.firstName} ${user.lastName} is now ${ROLE_LABELS[user.role]}.`,
      })
    },
    onError: (error) =>
      showFeedback({
        type: 'error',
        title: 'Role change failed',
        message: toUserMessage(error),
      }),
  })

  const statusMutation = useMutation(changeUserStatus, {
    onSuccess: (user) => {
      users.refetch()
      showFeedback({
        type: 'success',
        title: 'Account status updated',
        message: `${user.firstName} ${user.lastName} is now ${user.status}.`,
      })
    },
    onError: (error) =>
      showFeedback({
        type: 'error',
        title: 'Status change failed',
        message: toUserMessage(error),
      }),
  })

  const clearSearch = () => {
    setSearchDraft('')
    setSearch('')
    setPage(1)
  }

  const clearFilters = () => {
    clearSearch()
    setRoleFilter('')
  }

  const openRoleDialog = (user: AdminUserRecord) => {
    roleMutation.reset()
    setSelectedRole(isAssignableRole(user.role) ? user.role : 'CUSTOMER')
    setRoleTarget(user)
  }

  const saveRole = async () => {
    if (!roleTarget || roleMutation.isPending) return
    const confirmed = await confirmFeedback({
      type: 'warning',
      title: 'Change user role?',
      message: `${roleTarget.firstName} ${roleTarget.lastName} will change from ${ROLE_LABELS[roleTarget.role]} to ${ROLE_LABELS[selectedRole]}.`,
      confirmLabel: 'Change role',
      cancelLabel: 'Keep current role',
    })
    if (confirmed) await roleMutation.run(roleTarget.id, selectedRole)
  }

  const toggleStatus = async (user: AdminUserRecord) => {
    if (statusMutation.isPending) return
    const nextStatus = user.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
    const confirmed = await confirmFeedback({
      type: nextStatus === 'INACTIVE' ? 'warning' : 'confirmation',
      title:
        nextStatus === 'INACTIVE'
          ? 'Deactivate account?'
          : 'Reactivate account?',
      message:
        nextStatus === 'INACTIVE'
          ? `${user.firstName} ${user.lastName} will be signed out and unable to log in or use protected endpoints.`
          : `${user.firstName} ${user.lastName} will be able to sign in again.`,
      confirmLabel: nextStatus === 'INACTIVE' ? 'Deactivate' : 'Reactivate',
      cancelLabel: 'Cancel',
    })
    if (confirmed) await statusMutation.run(user.id, nextStatus)
  }

  const result = users.data
  const userList = result?.items ?? []
  const pagination = result?.pagination
  const hasFilters = search !== '' || roleFilter !== ''

  return (
    <div className="w-full max-w-full space-y-5 overflow-x-hidden pb-6 sm:pb-8">
      <section
        className="min-w-0 overflow-hidden rounded-xl border border-line bg-paper-pure shadow-xs"
        aria-labelledby="user-roles-heading"
      >
        {/* Header */}
        <div className="flex flex-col gap-3 border-b border-line bg-canvas/30 px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0">
            <p className="eyebrow text-graphite">Access control</p>
            <h2
              id="user-roles-heading"
              className="mt-2 text-[16px] font-semibold text-ink sm:text-[17px]"
            >
              User roles and account access
            </h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-graphite sm:text-[13px]">
              Roles determine permissions. Account status determines whether a
              user can access the system.
            </p>
          </div>

          <Action
            size="sm"
            variant="outline"
            onClick={users.refetch}
            disabled={users.isRefreshing}
            className="w-full justify-center sm:w-auto"
          >
            <RefreshCw
              size={14}
              strokeWidth={1.7}
              aria-hidden
              className={users.isRefreshing ? 'animate-spin' : ''}
            />
            Refresh
          </Action>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 gap-3 border-b border-line bg-canvas/20 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_13rem] sm:items-end sm:gap-4 sm:px-6">
          <div className="min-w-0">
            <TextField
              name="user-search"
              label="Search users"
              placeholder="Search by name or email…"
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
              autoComplete="off"
              trailing={
                searchDraft !== '' ? (
                  <button
                    type="button"
                    onClick={clearSearch}
                    aria-label="Clear search"
                    className="grid size-9 place-items-center text-graphite transition-colors hover:text-ink"
                  >
                    <X size={15} aria-hidden />
                  </button>
                ) : undefined
              }
            />
          </div>

          <div className="min-w-0">
            <SelectField
              name="user-role-filter"
              label="Role"
              value={roleFilter}
              onChange={(event) => {
                setRoleFilter(
                  event.target.value as '' | AdminUserRecord['role'],
                )
                setPage(1)
              }}
            >
              {ROLE_FILTER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </SelectField>
          </div>
        </div>

        {/* Content */}
        <div className="min-w-0 p-4 sm:p-6">
          {users.isLoading ? (
            <div
              className="space-y-3"
              aria-label="Loading users"
              role="status"
            >
              <Skeleton className="h-14 w-full rounded-lg" />
              <Skeleton className="h-14 w-full rounded-lg" />
              <Skeleton className="h-14 w-full rounded-lg" />
            </div>
          ) : users.error !== undefined ? (
            <ErrorState
              message={toUserMessage(users.error)}
              onRetry={users.refetch}
            />
          ) : userList.length === 0 ? (
            hasFilters ? (
              <EmptyState
                align="left"
                eyebrow="No matches"
                title="No matching users"
                description="No user matches that name, email, or role. Try a broader search or clear the filters."
                action={
                  <Action
                    size="sm"
                    variant="outline"
                    onClick={clearFilters}
                    className="w-full justify-center sm:w-auto"
                  >
                    Clear filters
                  </Action>
                }
                className="px-4 py-8"
              />
            ) : (
              <EmptyState
                align="left"
                eyebrow="No users"
                title="No users to manage"
                description="Registered users appear here."
                className="px-4 py-8"
              />
            )
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden min-w-0 overflow-x-auto lg:block">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-line text-[11px] font-semibold uppercase tracking-wide text-graphite">
                      <th scope="col" className="py-2.5 pr-4">
                        User
                      </th>
                      <th scope="col" className="py-2.5 pr-4">
                        Role
                      </th>
                      <th scope="col" className="py-2.5 pr-4">
                        Account status
                      </th>
                      <th scope="col" className="py-2.5 text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line-soft">
                    {userList.map((user) => (
                      <tr key={user.id}>
                        <td className="py-3 pr-4">
                          <span className="block truncate text-[13.5px] font-medium text-ink">
                            {user.firstName} {user.lastName}
                          </span>
                          <span className="block truncate text-[12px] text-graphite">
                            {user.email}
                          </span>
                        </td>
                        <td className="py-3 pr-4">
                          <span className="inline-flex rounded-full border border-line bg-canvas px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-graphite">
                            {ROLE_LABELS[user.role]}
                          </span>
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${
                              user.status === 'ACTIVE'
                                ? 'border-success/25 bg-success-soft text-success'
                                : 'border-line bg-canvas text-graphite'
                            }`}
                          >
                            {user.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <span className="inline-flex gap-2">
                            <Action
                              size="sm"
                              variant="outline"
                              onClick={() => openRoleDialog(user)}
                            >
                              Change role
                            </Action>
                            <Action
                              size="sm"
                              variant="outline"
                              onClick={() => void toggleStatus(user)}
                              disabled={statusMutation.isPending}
                            >
                              {user.status === 'ACTIVE'
                                ? 'Deactivate'
                                : 'Reactivate'}
                            </Action>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <ul className="space-y-2.5 lg:hidden">
                {userList.map((user) => (
                  <li
                    key={user.id}
                    className="min-w-0 space-y-3 rounded-xl border border-line bg-paper-pure p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-semibold text-ink">
                          {user.firstName} {user.lastName}
                        </p>
                        <p className="truncate text-[11.5px] text-graphite">
                          {user.email}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                          user.status === 'ACTIVE'
                            ? 'border-success/25 bg-success-soft text-success'
                            : 'border-line bg-canvas text-graphite'
                        }`}
                      >
                        {user.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10.5px] font-semibold uppercase tracking-wider text-graphite/70">
                        Role:
                      </span>
                      <span className="inline-flex rounded-full border border-line bg-canvas px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-graphite">
                        {ROLE_LABELS[user.role]}
                      </span>
                    </div>

                    <div className="flex flex-col gap-2 border-t border-line-soft pt-3 sm:flex-row">
                      <Action
                        size="sm"
                        variant="outline"
                        onClick={() => openRoleDialog(user)}
                        className="w-full justify-center sm:flex-1"
                      >
                        Change role
                      </Action>
                      <Action
                        size="sm"
                        variant="outline"
                        onClick={() => void toggleStatus(user)}
                        disabled={statusMutation.isPending}
                        className="w-full justify-center sm:flex-1"
                      >
                        {user.status === 'ACTIVE' ? 'Deactivate' : 'Reactivate'}
                      </Action>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Pagination */}
              <div className="mt-4 flex flex-col gap-3 border-t border-line-soft pt-3 text-[12px] text-graphite sm:flex-row sm:items-center sm:justify-between">
                <span>
                  {pagination?.total ?? 0} users · {pagination?.totalPages ?? 0}{' '}
                  pages · Page {pagination?.page ?? page}
                </span>
                <span className="flex gap-2">
                  <Action
                    size="sm"
                    variant="outline"
                    disabled={page <= 1 || users.isRefreshing}
                    onClick={() => setPage((current) => current - 1)}
                    className="flex-1 justify-center sm:flex-none"
                  >
                    Previous
                  </Action>
                  <Action
                    size="sm"
                    variant="outline"
                    disabled={
                      pagination === undefined ||
                      page >= pagination.totalPages ||
                      users.isRefreshing
                    }
                    onClick={() => setPage((current) => current + 1)}
                    className="flex-1 justify-center sm:flex-none"
                  >
                    Next
                  </Action>
                </span>
              </div>
            </>
          )}
        </div>
      </section>

      {roleTarget && (
        <Modal
          title="Change user role"
          onClose={() => setRoleTarget(null)}
          className="max-h-[90vh] overflow-y-auto"
          footer={
            <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Action
                variant="outline"
                onClick={() => setRoleTarget(null)}
                disabled={roleMutation.isPending}
                className="w-full justify-center sm:w-auto"
              >
                Cancel
              </Action>
              <Action
                onClick={() => void saveRole()}
                disabled={roleMutation.isPending}
                className="w-full justify-center sm:w-auto"
              >
                <ShieldCheck size={15} strokeWidth={1.7} aria-hidden />
                {roleMutation.isPending ? 'Saving…' : 'Review change'}
              </Action>
            </div>
          }
        >
          <p className="text-[13px] leading-relaxed text-graphite">
            Change the role for{' '}
            <strong className="font-semibold text-ink">
              {roleTarget.firstName} {roleTarget.lastName}
            </strong>
            . Current role: {ROLE_LABELS[roleTarget.role]}.
          </p>

          <div className="mt-4">
            <SelectField
              label="New role"
              name="role"
              value={selectedRole}
              onChange={(event) =>
                setSelectedRole(event.target.value as AssignableUserRole)
              }
            >
              {ROLE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </SelectField>
          </div>

          {roleMutation.error !== undefined && (
            <div className="mt-4">
              <FormError message={toUserMessage(roleMutation.error)} />
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}