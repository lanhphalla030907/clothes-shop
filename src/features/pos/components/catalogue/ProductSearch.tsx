interface ProductSearchProps {
  searchQuery: string
  onSearchChange: (query: string) => void
  searchInputRef: React.RefObject<HTMLInputElement | null>
}

export function ProductSearch({
  searchQuery,
  onSearchChange,
  searchInputRef,
}: ProductSearchProps) {
  return (
    <div className="relative w-full max-w-sm">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.3-4.3" />
      </svg>
      <input
        ref={searchInputRef}
        type="search"
        placeholder="Search products..."
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 pl-10 pr-4 text-base text-gray-900 placeholder-gray-400 transition-colors focus:border-gray-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-gray-900 md:text-sm"
      />
    </div>
  )
}