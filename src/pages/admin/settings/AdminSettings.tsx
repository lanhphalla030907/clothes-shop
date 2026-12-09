import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { ProfileSettingsForm } from '@/components/settings/ProfileSettingsForm'
import { ChangePasswordForm } from '@/components/settings/ChangePasswordForm'
import { AccountInformation } from '@/components/settings/AccountInformation'

export default function AdminSettings() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Account"
        title="Settings"
        description="Manage your admin profile, password, and account details."
      />

      <div className="space-y-6">
        <ProfileSettingsForm />
        <ChangePasswordForm />
        <AccountInformation />
      </div>
    </div>
  )
}
