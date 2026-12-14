import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export interface DataTablePaginationConfig {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
  onPageSizeChange?: (pageSize: number) => void
}

interface DataTablePaginationProps {
  pagination?: DataTablePaginationConfig
  dataLength: number
}

const pageSizeOptions = [10, 20, 50, 100]

export function DataTablePagination({ pagination, dataLength }: DataTablePaginationProps) {
  if (!pagination) return null

  const effectiveTotal = pagination.total ?? dataLength
  const totalPages = Math.ceil(effectiveTotal / pagination.pageSize)

  const getPageNumbers = () => {
    const current = pagination.page
    const total = totalPages
    const pages: (number | string)[] = []

    if (total <= 7) {
      for (let i = 1; i <= total; i++) {
        pages.push(i)
      }
    } else {
      pages.push(1)
      if (current <= 3) {
        for (let i = 2; i <= 4; i++) {
          pages.push(i)
        }
        pages.push('...')
        pages.push(total)
      } else if (current >= total - 2) {
        pages.push('...')
        for (let i = total - 3; i <= total; i++) {
          pages.push(i)
        }
      } else {
        pages.push('...')
        for (let i = current - 1; i <= current + 1; i++) {
          pages.push(i)
        }
        pages.push('...')
        pages.push(total)
      }
    }

    return pages
  }

  const pageNumbers = getPageNumbers()

  return (
    <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
      <div className='flex items-center gap-2'>
        <span className='text-sm text-muted-foreground'>Rows per page:</span>
        {pagination.onPageSizeChange ? (
          <Select
            value={String(pagination.pageSize)}
            onValueChange={(value) => {
              pagination.onPageSizeChange?.(Number(value))
            }}>
            <SelectTrigger className='w-[70px]'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {pageSizeOptions.map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <span className='text-sm font-medium'>{pagination.pageSize}</span>
        )}
      </div>

      {totalPages > 1 && (
        <div>
          <div className='flex items-center gap-2'>
            <Button
              variant='outline'
              size='sm'
              onClick={() => pagination.onPageChange(1)}
              disabled={pagination.page <= 1}>
              <ChevronsLeft className='h-4 w-4' />
            </Button>
            <Button
              variant='outline'
              size='sm'
              onClick={() => pagination.onPageChange(pagination.page - 1)}
              disabled={pagination.page <= 1}>
              <ChevronLeft className='h-4 w-4' />
            </Button>

            <div className='flex items-center gap-1'>
              {pageNumbers.map((page, idx) => {
                if (page === '...') {
                  return (
                    <span
                      key={`ellipsis-${pagination.page}-${idx}`}
                      className='px-2 text-muted-foreground'>
                      ...
                    </span>
                  )
                }

                const pageNum = page as number
                return (
                  <Button
                    key={pageNum}
                    variant={pagination.page === pageNum ? 'default' : 'outline'}
                    size='sm'
                    className='min-w-[40px]'
                    onClick={() => pagination.onPageChange(pageNum)}>
                    {pageNum}
                  </Button>
                )
              })}
            </div>

            <Button
              variant='outline'
              size='sm'
              onClick={() => pagination.onPageChange(pagination.page + 1)}
              disabled={pagination.page >= totalPages}>
              <ChevronRight className='h-4 w-4' />
            </Button>
            <Button
              variant='outline'
              size='sm'
              onClick={() => pagination.onPageChange(totalPages)}
              disabled={pagination.page >= totalPages}>
              <ChevronsRight className='h-4 w-4' />
            </Button>
          </div>
          <p className='pt-2 text-right text-sm text-muted-foreground'>
            Showing {((pagination.page - 1) * pagination.pageSize + 1).toLocaleString()} to{' '}
            {Math.min(pagination.page * pagination.pageSize, effectiveTotal).toLocaleString()} of{' '}
            {effectiveTotal.toLocaleString()}
          </p>
        </div>
      )}
    </div>
  )
}
