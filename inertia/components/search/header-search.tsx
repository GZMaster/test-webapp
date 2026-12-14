import { router } from '@inertiajs/react'
import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useRef, useState } from 'react'
import { Input } from '@/components/ui/input'
import api from '@/lib/http'
import { cn } from '@/lib/utils'

const MIN_SEARCH_LENGTH = 2
const SEARCH_DEBOUNCE_MS = 200

interface SearchItem {
  id: string
  title: string
  subtitle?: string
  url: string
  rank: number
}

interface SearchGroup {
  table: string
  label: string
  items: SearchItem[]
}

export function HeaderSearch() {
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [isFocused, setIsFocused] = useState(false)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const trimmedQuery = query.trim()
  const trimmedDebouncedQuery = debouncedQuery.trim()

  const { data, isFetching } = useQuery({
    queryKey: ['header-search', trimmedDebouncedQuery],
    queryFn: ({ signal }) =>
      api.get<{ query: string; groups: SearchGroup[] }>('/search', {
        params: { q: trimmedDebouncedQuery, limit: 5 },
        signal,
      }),
    enabled: trimmedDebouncedQuery.length >= MIN_SEARCH_LENGTH,
    staleTime: 10000,
  })

  const groups = data?.data.groups || []
  const showDropdown = isFocused && trimmedQuery.length >= MIN_SEARCH_LENGTH

  const handleItemSelect = (url: string) => {
    setIsFocused(false)
    setQuery('')
    setDebouncedQuery('')
    router.visit(url)
  }

  const handleQueryChange = (value: string) => {
    setQuery(value)
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }
    debounceTimerRef.current = setTimeout(() => {
      setDebouncedQuery(value)
    }, SEARCH_DEBOUNCE_MS)
  }

  return (
    <div className='relative w-[240px] sm:w-[300px]'>
      <Search className='pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
      <Input
        value={query}
        onChange={(e) => handleQueryChange(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        placeholder='Search...'
        className='h-9 pl-9'
      />

      {showDropdown && (
        <div className='absolute top-full z-50 mt-2 w-full overflow-hidden rounded-md border border-border bg-popover shadow-md'>
          <div className='max-h-80 overflow-y-auto p-1'>
            {isFetching ? (
              <div className='px-3 py-2 text-sm text-muted-foreground'>Searching...</div>
            ) : groups.length === 0 ? (
              <div className='px-3 py-2 text-sm text-muted-foreground'>No results</div>
            ) : (
              groups.map((group) => (
                <div key={group.table} className='py-1'>
                  <div className='px-2 py-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground'>
                    {group.label}
                  </div>
                  <div className='space-y-0.5'>
                    {group.items.map((item) => (
                      <button
                        key={`${group.table}-${item.id}`}
                        type='button'
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleItemSelect(item.url)}
                        className={cn(
                          'w-full rounded-sm px-2 py-2 text-left hover:bg-accent hover:text-accent-foreground',
                        )}>
                        <div className='truncate text-sm font-medium'>{item.title}</div>
                        {item.subtitle && (
                          <div className='truncate text-xs text-muted-foreground'>
                            {item.subtitle}
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
