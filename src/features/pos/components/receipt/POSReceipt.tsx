import { formatMoney } from '@/lib/format'
import type { PosSaleReceipt } from '@/features/pos/types'
import { posPaymentMethodLabel } from '@/features/pos/utils'

interface POSReceiptProps {
  receipt: PosSaleReceipt | null
}

export function POSReceipt({ receipt }: POSReceiptProps) {
  if (!receipt) return null

  return (
    <div id="pos-receipt" className="hidden print:flex print:justify-center print:items-start print:min-h-screen print:w-full bg-white text-black">
      {/* 
        Added print:flex, print:justify-center, and print:w-full to the parent 
        to ensure the receipt is centered on the physical page.
      */}
      <div
        className="w-full max-w-[80mm] p-6 font-mono text-[11px] leading-relaxed"
        style={{ fontFamily: 'IBM Plex Mono, monospace' }}
      >
        {/* Header */}
        <div className="mb-6 text-center">
          <h1 className="text-xl font-bold tracking-widest uppercase mb-1">LOMOR</h1>
          <p className="text-[10px] uppercase tracking-widest text-gray-600">Premium Essentials</p>
          <p className="text-[10px] text-gray-500 mt-1">123 Fashion Ave, New York, NY</p>
          <p className="text-[10px] text-gray-500">Tel: (555) 123-4567</p>
        </div>

        {/* Divider */}
        <div className="border-t border-dashed border-black my-4" />

        {/* Order Details */}
        <div className="mb-4 space-y-1.5">
          <div className="flex justify-between">
            <span className="text-gray-600">Order No.</span>
            <span className="font-bold">{receipt.orderNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Date</span>
            <span>{new Date(receipt.createdAt).toLocaleDateString()} {new Date(receipt.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Cashier</span>
            <span>{receipt.cashier.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Payment</span>
            <span className="uppercase">{posPaymentMethodLabel(receipt.paymentMethod)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Provider</span>
            <span className="uppercase">{receipt.payment.provider}</span>
          </div>
          {receipt.payment.providerReference && (
            <div className="flex justify-between">
              <span className="text-gray-600">Reference</span>
              <span>{receipt.payment.providerReference}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-gray-600">Status</span>
            <span className="uppercase font-bold">{receipt.paymentStatus}</span>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-dashed border-black my-4" />

        {/* Items Header */}
        <div className="flex justify-between text-[10px] uppercase font-bold mb-2">
          <span className="w-1/2">Item</span>
          <span className="w-1/4 text-center">Qty</span>
          <span className="w-1/4 text-right">Price</span>
        </div>

        {/* Items List */}
        <div className="space-y-2 mb-4">
          {receipt.items.map((item, index) => (
            <div key={index} className="flex flex-col">
              <div className="flex justify-between font-medium">
                <span className="w-1/2 truncate pr-2">{item.productName}</span>
                <span className="w-1/4 text-center">{item.quantity}</span>
                <span className="w-1/4 text-right">{formatMoney(item.lineTotal, receipt.currency)}</span>
              </div>
              {item.options.length > 0 && (
                <div className="text-[10px] text-gray-500 pl-1">
                  {item.options.map((opt) => `${opt.optionName}: ${opt.optionValue}`).join(' | ')}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Divider */}
        <div className="border-t border-dashed border-black my-4" />

        {/* Totals */}
        <div className="space-y-1.5 mb-4">
          <div className="flex justify-between text-gray-600">
            <span>Subtotal</span>
            <span>{formatMoney(receipt.totalAmount, receipt.currency)}</span>
          </div>
          {/* Note: Tax and discount would need to be added to the receipt type to display them accurately */}
          <div className="flex justify-between text-gray-600">
            <span>Tax</span>
            <span>$0.00</span>
          </div>
          <div className="flex justify-between text-gray-600">
            <span>Discount</span>
            <span>$0.00</span>
          </div>
          <div className="border-t border-black my-2 pt-2 flex justify-between text-base font-bold">
            <span>TOTAL</span>
            <span>{formatMoney(receipt.totalAmount, receipt.currency)}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-6">
          <p className="text-[10px] font-bold uppercase tracking-widest mb-1">Thank You</p>
          <p className="text-[10px] text-gray-500">For shopping at LOMOR</p>
          <p className="text-[10px] text-gray-400 mt-2">www.lomor.com</p>
          <div className="mt-4 text-[9px] text-gray-400">
            * Returns accepted within 30 days with receipt.
          </div>
        </div>
      </div>
    </div>
  )
}