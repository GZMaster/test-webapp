import { Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { DataTablePagination, type DataTablePaginationConfig } from './data-table-pagination'

interface Column<T> {
  key: string
  header: string
  cell?: (row: T) => React.ReactNode
  sortable?: boolean
  filterable?: boolean
  filterType?: 'text' | 'select' | 'date' | 'dateRange'
  filterOptions?: { value: string; label: string }[]
}

interface FilterPreset {
  name: string
  filters: Record<string, unknown>
}

interface DataTableProps<T extends { id?: string }> {
  columns: Column<T>[]
  data: T[]
  searchable?: boolean
  searchPlaceholder?: string
  searchValue?: string
  onSearchChange?: (value: string) => void
  pagination?: DataTablePaginationConfig
  onRowClick?: (row: T) => void
  loading?: boolean
  emptyMessage?: string
  // Bulk selection props
  selectable?: boolean
  selectedRows?: string[]
  onSelectionChange?: (selectedIds: string[]) => void
  getRowId?: (row: T) => string
  // Advanced filtering props
  filterable?: boolean
  filterPresets?: FilterPreset[]
  onFiltersChange?: (filters: Record<string, unknown>) => void
  initialFilters?: Record<string, unknown>
  // Bulk actions
  bulkActions?: {
    label: string
    action: (ids: string[]) => void | Promise<void>
    variant?: 'default' | 'destructive' | 'outline'
  }[]
}

export function DataTable<T extends { id?: string }>({
  columns,
  data,
  searchable,
  searchPlaceholder = 'Search...',
  searchValue,
  onSearchChange,
  pagination,
  onRowClick,
  loading,
  emptyMessage = 'No data available',
  selectable = false,
  selectedRows = [],
  onSelectionChange,
  getRowId = (row) => (row as { id: string }).id || '',
  bulkActions = [],
}: DataTableProps<T>) {
  const [localSearchQuery, setLocalSearchQuery] = useState(searchValue ?? '')

  const handleSearchChange = (value: string) => {
    setLocalSearchQuery(value)
    onSearchChange?.(value)
  }

  const handleSelectAll = (checked: boolean) => {
    if (!onSelectionChange) return
    if (checked) {
      const allIds = data.map(getRowId).filter(Boolean)
      onSelectionChange(allIds)
    } else {
      onSelectionChange([])
    }
  }

  const handleSelectRow = (rowId: string, checked: boolean) => {
    if (!onSelectionChange) return
    if (checked) {
      onSelectionChange([...selectedRows, rowId])
    } else {
      onSelectionChange(selectedRows.filter((id) => id !== rowId))
    }
  }

  const isAllSelected = data.length > 0 && data.every((row) => selectedRows.includes(getRowId(row)))

  return (
    <div className='space-y-4'>
      {/* Search and Filter Bar */}
      <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
        <div className='flex flex-1 items-center gap-2'>
          {searchable && (
            <div className='relative flex-1 max-w-sm'>
              <Search className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
              <Input
                placeholder={searchPlaceholder}
                value={localSearchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className='pl-10'
              />
            </div>
          )}
        </div>

        {/* Bulk Actions */}
        {selectable && selectedRows.length > 0 && (
          <div className='flex items-center gap-2'>
            <span className='text-sm text-muted-foreground'>{selectedRows.length} selected</span>
            {bulkActions.map((action) => (
              <Button
                key={action.label}
                variant={action.variant || 'outline'}
                size='sm'
                onClick={() => action.action(selectedRows)}>
                {action.label}
              </Button>
            ))}
          </div>
        )}
      </div>

      {/* Desktop Table View */}
      <div className='hidden md:block rounded-md border border-border'>
        <Table>
          <TableHeader>
            <TableRow>
              {selectable && (
                <TableHead className='w-12'>
                  <Checkbox
                    checked={isAllSelected}
                    onCheckedChange={handleSelectAll}
                    aria-label='Select all'
                  />
                </TableHead>
              )}
              {columns.map((column) => (
                <TableHead key={column.key}>{column.header}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length + (selectable ? 1 : 0)}
                  className='h-24 text-center'>
                  <div className='flex items-center justify-center'>
                    <div className='h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent' />
                  </div>
                </TableCell>
              </TableRow>
            ) : data.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length + (selectable ? 1 : 0)}
                  className='h-24 text-center'>
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              data.map((row) => {
                const rowId = getRowId(row)
                const isSelected = selectedRows.includes(rowId)
                const rowKey = rowId || `row-${Math.random()}`
                return (
                  <TableRow
                    key={rowKey}
                    onClick={() => onRowClick?.(row)}
                    className={cn(onRowClick && 'cursor-pointer', isSelected && 'bg-muted/50')}>
                    {selectable && (
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={(checked) => handleSelectRow(rowId, checked as boolean)}
                          aria-label={`Select ${rowId}`}
                        />
                      </TableCell>
                    )}
                    {columns.map((column) => (
                      <TableCell key={column.key}>
                        {column.cell
                          ? column.cell(row)
                          : String((row as Record<string, unknown>)[column.key] ?? '')}
                      </TableCell>
                    ))}
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Mobile Card View */}
      <div className='md:hidden space-y-3'>
        {loading ? (
          <div className='flex items-center justify-center h-24 rounded-md border border-border'>
            <div className='h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent' />
          </div>
        ) : data.length === 0 ? (
          <div className='text-center h-24 flex items-center justify-center rounded-md border border-border'>
            {emptyMessage}
          </div>
        ) : (
          data.map((row) => {
            const rowId = getRowId(row)
            const isSelected = selectedRows.includes(rowId)
            const isClickable = Boolean(onRowClick)
            const rowKey = rowId || `row-${Math.random()}`
            const actionsColumn = columns.find((col) => col.key === 'actions')
            const dataColumns = columns.filter((col) => col.key !== 'actions')

            const Content = (
              <>
                {selectable && (
                  <div className='flex items-center gap-2 pb-2 border-b'>
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={(checked) => handleSelectRow(rowId, checked as boolean)}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Select ${rowId}`}
                    />
                    <span className='text-xs text-muted-foreground'>Select</span>
                  </div>
                )}
                {dataColumns.map((column) => (
                  <div key={column.key} className='flex flex-col gap-1'>
                    <div className='text-xs font-medium text-muted-foreground'>{column.header}</div>
                    <div className='text-sm'>
                      {column.cell
                        ? column.cell(row)
                        : String((row as Record<string, unknown>)[column.key] ?? '')}
                    </div>
                  </div>
                ))}
              </>
            )

            if (isClickable) {
              return (
                <div
                  key={rowKey}
                  className={cn(
                    'rounded-md border border-border overflow-hidden',
                    isSelected && 'bg-muted/50',
                  )}>
                  <button
                    type='button'
                    onClick={() => onRowClick?.(row)}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' || e.key === ' ') && onRowClick) {
                        e.preventDefault()
                        onRowClick(row)
                      }
                    }}
                    tabIndex={0}
                    className={cn(
                      'w-full p-4 space-y-2 text-left',
                      'cursor-pointer hover:bg-muted/50 transition-colors focus:outline-none focus:ring-2 focus:ring-ring',
                    )}>
                    {Content}
                  </button>
                  {actionsColumn && (
                    <div className='px-4 pb-4 border-t bg-muted/20'>
                      {actionsColumn.cell?.(row)}
                    </div>
                  )}
                </div>
              )
            }

            return (
              <div key={rowKey} className='rounded-md border border-border p-4 space-y-2'>
                {Content}
                {actionsColumn && <div className='pt-2 border-t'>{actionsColumn.cell?.(row)}</div>}
              </div>
            )
          })
        )}
      </div>

      {/* Pagination */}
      <DataTablePagination pagination={pagination} dataLength={data.length} />
    </div>
  )
}
