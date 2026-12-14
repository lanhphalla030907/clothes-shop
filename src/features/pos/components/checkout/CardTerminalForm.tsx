import { AlertCircle } from 'lucide-react'

export function CardTerminalForm() {
  return (
    <div className="flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
      <AlertCircle size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-amber-600" />
      <span>
        Confirm the external card terminal approved payment before recording. No physical terminal is connected to LOMOR.
      </span>
    </div>
  )
}