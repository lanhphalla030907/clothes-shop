import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AccountInformation } from '@/components/settings/AccountInformation'
import { ChangePasswordForm } from '@/components/settings/ChangePasswordForm'
import { ProfileSettingsForm } from '@/components/settings/ProfileSettingsForm'

export default function CashierProfile() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Cashier Account"
        title="My Profile"
        description="View your cashier terminal identity, update your name or phone number, and manage your password."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <ProfileSettingsForm />
        <ChangePasswordForm />
      </div>

      <AccountInformation />
    </div>
  )
}
