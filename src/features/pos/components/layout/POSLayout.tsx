import { type ReactNode } from 'react'

interface POSLayoutProps {
  children: ReactNode
  catalogue: ReactNode
  cart: ReactNode
}

/**
 * The POS workstation frame: header/modals in `children`, then the catalogue
 * and the cart side by side. Each side brings its own section/aside element.
 */
export function POSLayout({ children, catalogue, cart }: POSLayoutProps) {
  return (
    <div className="flex h-svh flex-col bg-gray-50">
      {children}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row relative">
        {catalogue}
        {cart}
      </div>
    </div>
  )
}
