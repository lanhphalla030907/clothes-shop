interface ClearCartDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
}

export function ClearCartDialog({ isOpen, onClose, onConfirm }: ClearCartDialogProps) {
  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[380px] overflow-hidden rounded-xl bg-white shadow-2xl ring-1 ring-black/5 animate-in zoom-in-95 duration-200"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-4 bg-red-50">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="text-red-500"
            aria-hidden
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <h3 className="text-lg font-semibold text-red-600">Clear Cart?</h3>
        </div>
        <p className="px-5 py-5 text-sm text-gray-600">
          All items will be removed from the current sale. This action cannot be undone.
        </p>
        <div className="flex gap-3 border-t border-gray-100 bg-gray-50 px-5 py-4">
          <button
            onClick={onClose}
            className="h-10 flex-1 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-600 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onConfirm()
              onClose()
            }}
            className="h-10 flex-1 rounded-md bg-red-600 text-sm font-semibold text-white hover:bg-red-700"
          >
            Clear Cart
          </button>
        </div>
      </div>
    </div>
  )
}
