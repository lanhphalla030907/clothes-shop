import { PageHeader } from '@/components/account/PageHeader'
import { ProfileSettingsForm } from '@/components/settings/ProfileSettingsForm'
import { ChangePasswordForm } from '@/components/settings/ChangePasswordForm'
import { AccountInformation } from '@/components/settings/AccountInformation'

export default function Settings() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Manage your profile, password, and account details."
      />

      <div className="space-y-6">
        <ProfileSettingsForm />
        <ChangePasswordForm />
        <AccountInformation />
      </div>
    </div>
  )
}
