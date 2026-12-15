import { AlertCircle, CheckCircle2, ExternalLink, Smartphone } from 'lucide-react'
import { formatMoney } from '@/lib/format'
import type { PosPaymentProvider } from '@/features/pos/types'

interface QrCodePaymentFormProps {
  totalAmount: number
  currency: string
  provider: PosPaymentProvider | ''
  setProvider: (value: PosPaymentProvider | '') => void
  reference: string
  setReference: (value: string) => void
  confirmed: boolean
  setConfirmed: (value: boolean) => void
}

/**
 * Manual ABA Merchant QR instructions.
 *
 * LOMOR does not generate, display, or verify an ABA QR code. The cashier
 * selects ABA Merchant, creates the dynamic QR inside ABA Merchant App for the
 * exact amount shown here, then confirms an incoming transaction after checking
 * ABA Merchant transaction history independently. No deep link is offered
 * because no verified ABA Merchant URL is known.
 */
export function QrCodePaymentForm({
  totalAmount,
  currency,
  provider,
  setProvider,
  reference,
  setReference,
  confirmed,
  setConfirmed,
}: QrCodePaymentFormProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <label
              htmlFor="qr-provider-select"
              className="block text-[11px] font-semibold uppercase tracking-wider text-gray-500"
            >
              QR Provider
            </label>
            <select
              id="qr-provider-select"
              value={provider}
              onChange={(event) => {
                const next = event.target.value as PosPaymentProvider | ''
                setProvider(next)
                if (next !== 'ABA') {
                  setConfirmed(false)
                }
              }}
              className="mt-1 h-9 w-full rounded-md border border-gray-300 bg-white px-2.5 text-base font-semibold text-gray-900 focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900 md:text-sm"
            >
              <option value="">Select QR provider…</option>
              <option value="ABA">ABA Merchant</option>
            </select>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-white px-2 py-1 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-200">
            <Smartphone size={12} strokeWidth={2} aria-hidden />
            Manual QR
          </span>
        </div>
        <div className="mt-3 border-t border-gray-200 pt-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
            Exact amount to collect
          </p>
          <p className="mt-0.5 text-2xl font-bold tabular-nums tracking-tight text-gray-900">
            {formatMoney(String(totalAmount.toFixed(2)), currency)}
          </p>
          <p className="mt-0.5 text-[11px] text-gray-500">
            {currency} · use this exact amount in ABA Merchant
          </p>
        </div>
      </div>

      {provider === '' ? (
        <div className="flex gap-2 rounded-lg bg-amber-50 p-3 text-[12px] text-amber-900 ring-1 ring-amber-200">
          <AlertCircle
            size={16}
            strokeWidth={2}
            className="mt-0.5 shrink-0 text-amber-600"
          />
          <span>Select a QR provider above to continue with manual verification.</span>
        </div>
      ) : (
        <>
          <ol className="space-y-2 text-sm text-gray-700">
            <li className="flex gap-2">
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-gray-900 text-[10px] font-bold text-white">
                1
              </span>
              <span>Open the ABA Merchant App on your phone.</span>
            </li>
            <li className="flex gap-2">
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-gray-900 text-[10px] font-bold text-white">
                2
              </span>
              <span>
                Generate a Dynamic QR for exactly{' '}
                <span className="font-semibold tabular-nums">
                  {formatMoney(String(totalAmount.toFixed(2)), currency)} ({currency})
                </span>
                .
              </span>
            </li>
            <li className="flex gap-2">
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-gray-900 text-[10px] font-bold text-white">
                3
              </span>
              <span>Ask the customer to scan and pay with their bank app.</span>
            </li>
            <li className="flex gap-2">
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-gray-900 text-[10px] font-bold text-white">
                4
              </span>
              <span>
                Check the incoming transaction in ABA Merchant transaction history before confirming below.
              </span>
            </li>
          </ol>

          <div className="flex gap-2 rounded-lg bg-amber-50 p-3 text-[12px] text-amber-900 ring-1 ring-amber-200">
            <AlertCircle
              size={16}
              strokeWidth={2}
              className="mt-0.5 shrink-0 text-amber-600"
            />
            <span>
              Verification is manual, not an ABA API check. LOMOR does not
              generate this QR and does not accept a customer screenshot as
              proof. Confirm only after seeing the exact amount and currency in
              ABA Merchant transaction history.
            </span>
          </div>

          <div>
            <label
              htmlFor="aba-transaction-reference"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              ABA transaction reference{' '}
              <span className="font-normal text-gray-400">(optional)</span>
            </label>
            <input
              id="aba-transaction-reference"
              type="text"
              value={reference}
              onChange={(event) => setReference(event.target.value)}
              maxLength={100}
              placeholder="Reference shown in ABA Merchant"
              className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-base text-gray-900 focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900 md:text-sm"
            />
            <p className="mt-1 text-[11px] text-gray-500">
              Enter it only if ABA Merchant displays one. LOMOR never invents a
              reference.
            </p>
          </div>

          <label
            htmlFor="aba-payment-confirmed"
            className={`flex cursor-pointer gap-2 rounded-lg border p-3 text-sm transition-colors ${
              confirmed
                ? 'border-green-300 bg-green-50 text-green-900'
                : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
            }`}
          >
            <input
              id="aba-payment-confirmed"
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
              className="mt-0.5 size-4 shrink-0 rounded border-gray-300 text-gray-900 focus:ring-gray-900"
            />
            <span>
              {confirmed && (
                <CheckCircle2
                  size={14}
                  strokeWidth={2}
                  className="mr-1 inline text-green-600"
                  aria-hidden
                />
              )}
              I checked the ABA Merchant transaction history and confirmed the
              exact amount ({formatMoney(String(totalAmount.toFixed(2)), currency)}) and
              currency ({currency}) were received.
            </span>
          </label>

          <p className="flex items-center gap-1.5 text-[11px] text-gray-500">
            <ExternalLink size={12} strokeWidth={2} aria-hidden />
            Open ABA Merchant App manually. LOMOR does not provide an automatic
            ABA integration or deep link.
          </p>
        </>
      )}
    </div>
  )
}
