import { useState, type ReactNode } from 'react'
import {
  Bell,
  ChevronRight,
  Clock3,
  Globe,
  KeyRound,
  Palette,
  ShieldCheck,
  Store,
  UserRound,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { Panel, PanelHeader } from '@/components/account/PageHeader'
import { ProfileSettingsForm } from '@/components/settings/ProfileSettingsForm'
import { ChangePasswordForm } from '@/components/settings/ChangePasswordForm'
import { AccountInformation } from '@/components/settings/AccountInformation'
import { StoreSettingsForm } from '@/components/settings/StoreSettingsForm'

type SectionId = 'account' | 'security' | 'store' | 'notifications' | 'preferences'

type Section = {
  id: SectionId
  label: string
  description: string
  icon: LucideIcon
}

const SECTIONS: ReadonlyArray<Section> = [
  {
    id: 'account',
    label: 'My Account',
    description: 'Profile and account details',
    icon: UserRound,
  },
  {
    id: 'security',
    label: 'Security',
    description: 'Password and sign-in safety',
    icon: ShieldCheck,
  },
  {
    id: 'store',
    label: 'Store Settings',
    description: 'Store profile and branding',
    icon: Store,
  },
  {
    id: 'notifications',
    label: 'Notifications',
    description: 'Alerts and updates',
    icon: Bell,
  },
  {
    id: 'preferences',
    label: 'Preferences',
    description: 'Display and workspace defaults',
    icon: Palette,
  },
]

function SectionNavButton({
  section,
  active,
  onSelect,
}: {
  section: Section
  active: boolean
  onSelect: (id: SectionId) => void
}) {
  const Icon = section.icon
  return (
    <button
      type="button"
      onClick={() => onSelect(section.id)}
      aria-current={active ? 'true' : undefined}
      className={[
        'group flex min-h-11 w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-all duration-150',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
        active
          ? 'border-ink bg-ink text-paper shadow-xs'
          : 'border-transparent bg-transparent text-ink hover:border-line hover:bg-bone',
      ].join(' ')}
    >
      <span
        aria-hidden
        className={[
          'grid size-8 shrink-0 place-items-center rounded-md border transition-colors',
          active
            ? 'border-paper/20 bg-paper/10 text-paper'
            : 'border-line bg-paper-pure text-graphite group-hover:text-ink',
        ].join(' ')}
      >
        <Icon size={16} strokeWidth={1.8} />
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={[
            'block text-[13px] font-semibold tracking-[-0.01em]',
            active ? 'text-paper' : 'text-ink',
          ].join(' ')}
        >
          {section.label}
        </span>
        <span
          className={[
            'mt-0.5 block truncate text-[11px] leading-relaxed',
            active ? 'text-paper/75' : 'text-graphite',
          ].join(' ')}
        >
          {section.description}
        </span>
      </span>
      <ChevronRight
        size={14}
        strokeWidth={1.8}
        aria-hidden
        className={[
          'hidden shrink-0 transition-transform duration-150 sm:block',
          active
            ? 'translate-x-0 text-paper/80'
            : 'text-ash group-hover:translate-x-0.5 group-hover:text-graphite',
        ].join(' ')}
      />
    </button>
  )
}

function MobileSectionButton({
  section,
  active,
  onSelect,
}: {
  section: Section
  active: boolean
  onSelect: (id: SectionId) => void
}) {
  const Icon = section.icon
  return (
    <button
      type="button"
      onClick={() => onSelect(section.id)}
      aria-current={active ? 'true' : undefined}
      className={[
        'inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-3.5 text-[12px] font-semibold tracking-[0.01em] transition-colors duration-150',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
        active
          ? 'border-ink bg-ink text-paper'
          : 'border-line bg-paper-pure text-graphite hover:border-graphite/40 hover:text-ink',
      ].join(' ')}
    >
      <Icon size={14} strokeWidth={1.8} aria-hidden />
      <span>{section.label}</span>
    </button>
  )
}

function SectionContent({
  id,
  active,
  children,
}: {
  id: SectionId
  active: boolean
  children: ReactNode
}) {
  const label = SECTIONS.find((s) => s.id === id)?.label
  return (
    <section
      id={`settings-section-${id}`}
      aria-label={label}
      hidden={!active}
      className={active ? 'min-w-0 space-y-5 sm:space-y-6' : undefined}
    >
      {children}
    </section>
  )
}

function ComingSoonPanel({
  title,
  description,
  icon: Icon,
  items,
  note,
}: {
  title: string
  description: string
  icon: LucideIcon
  items: Array<{ label: string; detail: string; icon: LucideIcon }>
  note: string
}) {
  return (
    <Panel className="min-w-0">
      <PanelHeader
        title={title}
        hint={description}
        action={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-bone px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-graphite">
            <Clock3 size={12} strokeWidth={1.8} aria-hidden />
            Coming soon
          </span>
        }
      />
      <div className="px-4 py-4 sm:px-6 sm:py-5">
        <div className="flex flex-col gap-4 rounded-xl border border-dashed border-line bg-canvas/50 p-4 sm:flex-row sm:items-start sm:gap-5 sm:p-5">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-paper-pure text-ink shadow-xs sm:size-12">
            <Icon size={20} strokeWidth={1.6} aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[14.5px] font-semibold tracking-[-0.01em] text-ink">
              This section is not available yet
            </p>
            <p className="mt-1.5 max-w-2xl text-[12.5px] leading-relaxed text-graphite sm:text-[13px]">
              {note}
            </p>
          </div>
        </div>

        <ul className="mt-4 grid gap-2.5 sm:mt-5 sm:grid-cols-2 sm:gap-3">
          {items.map((item) => {
            const ItemIcon = item.icon
            return (
              <li
                key={item.label}
                className="min-w-0 rounded-lg border border-line-soft bg-paper-pure p-3.5 sm:p-4"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-md bg-bone text-graphite">
                    <ItemIcon size={15} strokeWidth={1.7} aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-ink">
                      {item.label}
                    </p>
                    <p className="mt-1 text-[12px] leading-relaxed text-graphite">
                      {item.detail}
                    </p>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </Panel>
  )
}

function SecurityInfoPanel() {
  return (
    <Panel className="min-w-0">
      <PanelHeader
        title="Security information"
        hint="Good practices that help keep your admin account protected."
      />
      <div className="px-4 py-4 sm:px-6 sm:py-5">
        <ul className="space-y-4">
          {[
            {
              title: 'Use a strong, unique password',
              detail:
                'Choose a password you do not reuse on other services. Longer passwords are harder to guess.',
            },
            {
              title: 'Sign out on shared devices',
              detail:
                'If you access the admin studio from a shared computer, sign out when you are finished.',
            },
            {
              title: 'Password changes reset sessions',
              detail:
                'When you update your password, active sessions are revoked and you will need to sign in again.',
            },
          ].map((item) => (
            <li key={item.title} className="flex gap-3">
              <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-bone text-ink">
                <ShieldCheck size={13} strokeWidth={1.8} aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-ink">
                  {item.title}
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-graphite">
                  {item.detail}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  )
}

export default function AdminSettings() {
  const [activeSection, setActiveSection] = useState<SectionId>('account')
  const active =
    SECTIONS.find((section) => section.id === activeSection) ?? SECTIONS[0]

  return (
    <div className="min-w-0 space-y-5 overflow-x-hidden pb-6 sm:space-y-6">
      <AdminPageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Manage your account, security, and workspace preferences for the LOMOR admin studio."
      />

      {/* Mobile section tab bar — full width, scrollable, outside sticky sidebar */}
      <div className="lg:hidden">
        <nav
          aria-label="Settings sections"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {SECTIONS.map((section) => (
            <MobileSectionButton
              key={section.id}
              section={section}
              active={section.id === activeSection}
              onSelect={setActiveSection}
            />
          ))}
        </nav>
      </div>

      <div className="grid min-w-0 gap-5 sm:gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
        {/* Desktop sidebar only */}
        <aside className="hidden lg:sticky lg:top-20 lg:block">
          <Panel className="overflow-hidden">
            <div className="border-b border-line px-4 py-4 sm:px-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-graphite/80">
                Settings center
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-graphite">
                Choose a section to manage.
              </p>
            </div>

            <nav aria-label="Settings sections" className="p-3">
              <div className="space-y-1.5">
                {SECTIONS.map((section) => (
                  <SectionNavButton
                    key={section.id}
                    section={section}
                    active={section.id === activeSection}
                    onSelect={setActiveSection}
                  />
                ))}
              </div>
            </nav>

            <div className="border-t border-line bg-bone/40 px-4 py-3 sm:px-5">
              <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-graphite/70">
                Current section
              </p>
              <p className="mt-1 text-[13px] font-semibold text-ink">
                {active.label}
              </p>
            </div>
          </Panel>
        </aside>

        {/* Content */}
        <div className="min-w-0">
          <SectionContent id="account" active={activeSection === 'account'}>
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-graphite/80">
                My Account
              </p>
              <p className="text-[13px] leading-relaxed text-graphite">
                Update your personal details and review your account
                information.
              </p>
            </div>
            <ProfileSettingsForm />
            <AccountInformation />
          </SectionContent>

          <SectionContent id="security" active={activeSection === 'security'}>
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-graphite/80">
                Security
              </p>
              <p className="text-[13px] leading-relaxed text-graphite">
                Manage your password and keep your admin access secure.
              </p>
            </div>
            <ChangePasswordForm />
            <SecurityInfoPanel />
          </SectionContent>

          <SectionContent id="store" active={activeSection === 'store'}>
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-graphite/80">
                Store Settings
              </p>
              <p className="text-[13px] leading-relaxed text-graphite">
                Configure your store profile, public contact details, address,
                and social links.
              </p>
            </div>
            <StoreSettingsForm />
          </SectionContent>

          <SectionContent
            id="notifications"
            active={activeSection === 'notifications'}
          >
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-graphite/80">
                Notifications
              </p>
              <p className="text-[13px] leading-relaxed text-graphite">
                Notification preferences will appear here when configurable
                delivery settings are supported.
              </p>
            </div>
            <ComingSoonPanel
              title="Notification preferences"
              description="Control how operational alerts are delivered to administrators."
              icon={Bell}
              note="Notification preference controls are not implemented yet. LOMOR already sends system notifications for key events, but user-configurable toggles are not available and are not simulated in this UI."
              items={[
                {
                  label: 'Order alerts',
                  detail:
                    'Future controls for new order, cancellation, and payment event notifications.',
                  icon: Bell,
                },
                {
                  label: 'Inventory alerts',
                  detail:
                    'Future controls for low-stock and out-of-stock operational warnings.',
                  icon: Store,
                },
                {
                  label: 'Delivery channels',
                  detail:
                    'In-app, email, or push delivery options when preference storage exists.',
                  icon: Globe,
                },
                {
                  label: 'Role-aware defaults',
                  detail:
                    'Safe defaults so important admin alerts are not accidentally disabled.',
                  icon: ShieldCheck,
                },
              ]}
            />
          </SectionContent>

          <SectionContent
            id="preferences"
            active={activeSection === 'preferences'}
          >
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-graphite/80">
                Preferences
              </p>
              <p className="text-[13px] leading-relaxed text-graphite">
                Personal workspace preferences will be available here in a
                future update.
              </p>
            </div>
            <ComingSoonPanel
              title="Workspace preferences"
              description="Customize how the admin workspace looks and formats information."
              icon={Palette}
              note="Preference settings are not implemented yet. Appearance, language, timezone, and date-format options are not saved because the application does not have preference persistence for them yet."
              items={[
                {
                  label: 'Appearance',
                  detail:
                    'Theme selection will be added when the admin interface supports it end to end.',
                  icon: Palette,
                },
                {
                  label: 'Language',
                  detail:
                    'Language selection requires application-wide localization support.',
                  icon: Globe,
                },
                {
                  label: 'Timezone',
                  detail:
                    'Timezone preferences need consistent time handling across the workspace.',
                  icon: Clock3,
                },
                {
                  label: 'Date & time format',
                  detail:
                    'Display formats will be configurable once shared formatting preferences exist.',
                  icon: KeyRound,
                },
              ]}
            />
          </SectionContent>
        </div>
      </div>
    </div>
  )
}