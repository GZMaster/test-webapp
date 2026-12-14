import { Head, router } from '@inertiajs/react'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { AppCard } from '@/components/ui/app-card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Stack } from '@/components/ui/stack'
import api from '@/lib/http'

export default function WorkspaceOnboardingPage() {
  const [workspaceName, setWorkspaceName] = useState('')

  const createWorkspaceMutation = useMutation({
    mutationFn: (name: string) => api.post('/teams', { name }),
    onSuccess: async (res) => {
      const workspaceId = (res.data as { data?: { team?: { id?: string } } })?.data?.team?.id
      if (workspaceId) {
        await api.post('/teams/switch', { workspaceId })
      }

      toast.success('Workspace created')
      router.visit('/dashboard')
    },
    onError: () => {
      toast.error('Failed to create workspace')
    },
  })

  return (
    <div className='min-h-screen bg-background p-6'>
      <Head title='Set up workspace' />
      <div className='mx-auto max-w-lg pt-16'>
        <AppCard
          title='Create your first workspace'
          description='A workspace is where your team collaborates.'>
          <Stack spacing={4}>
            <div className='space-y-2'>
              <Label htmlFor='workspaceName'>Workspace name</Label>
              <Input
                id='workspaceName'
                value={workspaceName}
                onChange={(event) => setWorkspaceName(event.target.value)}
                placeholder='Acme Inc.'
              />
            </div>
            <Button
              isLoading={createWorkspaceMutation.isPending}
              loadingText='Creating...'
              disabled={!workspaceName.trim()}
              onClick={() => createWorkspaceMutation.mutate(workspaceName.trim())}>
              Continue
            </Button>
          </Stack>
        </AppCard>
      </div>
    </div>
  )
}
