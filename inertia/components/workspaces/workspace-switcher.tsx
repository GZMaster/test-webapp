import { router, usePage } from '@inertiajs/react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check, ChevronsUpDown, Loader2, Plus } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import api from '@/lib/http'
import { cn } from '@/lib/utils'

type WorkspaceOption = {
  id: string
  name: string
}

type SharedWorkspaceProps = {
  workspaces?: WorkspaceOption[]
  activeWorkspaceId?: string | null
}

export function WorkspaceSwitcher() {
  const page = usePage()
  const queryClient = useQueryClient()
  const [workspaceName, setWorkspaceName] = useState('')
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const shared = page.props as SharedWorkspaceProps
  const workspaces = shared.workspaces ?? []
  const activeWorkspaceId = shared.activeWorkspaceId ?? null

  const activeWorkspaceName = useMemo(() => {
    return workspaces.find((workspace) => workspace.id === activeWorkspaceId)?.name ?? 'Workspace'
  }, [workspaces, activeWorkspaceId])

  const switchMutation = useMutation({
    mutationFn: (workspaceId: string) => api.post('/teams/switch', { workspaceId }),
    onSuccess: async () => {
      await queryClient.invalidateQueries()
      router.reload({ only: ['workspaces', 'activeWorkspaceId'] })
      toast.success('Workspace switched')
    },
    onError: () => {
      toast.error('Failed to switch workspace')
    },
  })

  const createMutation = useMutation({
    mutationFn: (name: string) => api.post('/teams', { name }),
    onSuccess: async (res) => {
      const createdWorkspaceId = (res.data as { data?: { team?: { id?: string } } })?.data?.team?.id
      if (createdWorkspaceId) {
        await api.post('/teams/switch', { workspaceId: createdWorkspaceId })
      }

      setWorkspaceName('')
      setIsCreateDialogOpen(false)
      await queryClient.invalidateQueries()
      router.reload({ only: ['workspaces', 'activeWorkspaceId', 'needsWorkspaceOnboarding'] })
      toast.success('Workspace created successfully')
    },
    onError: () => {
      toast.error('Failed to create workspace')
    },
  })

  // Auto-focus input when dialog opens
  useEffect(() => {
    if (isCreateDialogOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 0)
    }
  }, [isCreateDialogOpen])

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault()
    const name = workspaceName.trim()
    if (!name || createMutation.isPending) return
    createMutation.mutate(name)
  }

  const handleOpenChange = (open: boolean) => {
    setIsCreateDialogOpen(open)
    if (!open) {
      setWorkspaceName('')
    }
  }

  return (
    <>
      <div className='border-b p-3'>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type='button'
              className={cn(
                'w-full rounded-md px-2 py-2 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors',
                'flex items-center justify-between gap-2 text-left',
              )}
              disabled={switchMutation.isPending}>
              <div className='flex items-center gap-2 min-w-0 flex-1'>
                <div className='flex h-6 w-6 items-center justify-center rounded bg-primary/10 text-primary text-xs font-semibold shrink-0'>
                  {activeWorkspaceName.charAt(0).toUpperCase()}
                </div>
                <span className='truncate text-sm font-medium'>{activeWorkspaceName}</span>
              </div>
              {switchMutation.isPending ? (
                <Loader2 className='h-4 w-4 animate-spin text-muted-foreground shrink-0' />
              ) : (
                <ChevronsUpDown className='h-4 w-4 text-muted-foreground shrink-0' />
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align='start' className='w-64'>
            <DropdownMenuGroup>
              <DropdownMenuLabel className='text-xs text-muted-foreground font-normal'>
                Workspaces ({workspaces.length})
              </DropdownMenuLabel>
              {workspaces.length === 0 ? (
                <div className='px-2 py-6 text-center text-sm text-muted-foreground'>
                  No workspaces yet
                </div>
              ) : (
                workspaces.map((workspace) => (
                  <DropdownMenuItem
                    key={workspace.id}
                    onClick={() => switchMutation.mutate(workspace.id)}
                    disabled={switchMutation.isPending}
                    className='flex items-center gap-2'>
                    <div className='flex h-6 w-6 items-center justify-center rounded bg-muted text-xs font-semibold shrink-0'>
                      {workspace.name.charAt(0).toUpperCase()}
                    </div>
                    <span className='truncate flex-1'>{workspace.name}</span>
                    <Check
                      className={cn(
                        'h-4 w-4 shrink-0',
                        workspace.id === activeWorkspaceId ? 'opacity-100' : 'opacity-0',
                      )}
                    />
                  </DropdownMenuItem>
                ))
              )}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => setIsCreateDialogOpen(true)}
              className='flex items-center gap-2 text-primary'>
              <Plus className='h-4 w-4' />
              <span>Create new workspace</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog open={isCreateDialogOpen} onOpenChange={handleOpenChange}>
        <DialogContent className='sm:max-w-md'>
          <DialogHeader>
            <DialogTitle>Create workspace</DialogTitle>
            <DialogDescription>
              Give your new workspace a name. You can always change this later.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className='space-y-4 py-4'>
              <div className='space-y-2'>
                <Label htmlFor='workspace-name'>Workspace name</Label>
                <Input
                  ref={inputRef}
                  id='workspace-name'
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  placeholder='Acme Inc.'
                  disabled={createMutation.isPending}
                  maxLength={255}
                  autoComplete='off'
                />
                {workspaceName.trim() && (
                  <p className='text-xs text-muted-foreground'>
                    {workspaceName.trim().length}/255 characters
                  </p>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button
                type='button'
                variant='outline'
                onClick={() => handleOpenChange(false)}
                disabled={createMutation.isPending}>
                Cancel
              </Button>
              <Button type='submit' disabled={!workspaceName.trim() || createMutation.isPending}>
                {createMutation.isPending && <Loader2 className='mr-2 h-4 w-4 animate-spin' />}
                Create workspace
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
