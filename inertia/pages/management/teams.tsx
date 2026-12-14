import { Head } from '@inertiajs/react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import type { Column, PaginatedResponse } from '#types/extra'
import type { RawWorkspace, RawWorkspaceMember } from '#types/model-types'
import { DataTable } from '@/components/dashboard/data-table'
import { DashboardLayout } from '@/components/dashboard/layout'
import { PageHeader } from '@/components/dashboard/page_header'
import { PendingInvitations } from '@/components/teams/pending-invitations'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AppCard } from '@/components/ui/app-card'
import { BaseModal } from '@/components/ui/base-modal'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { HStack } from '@/components/ui/hstack'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Stack } from '@/components/ui/stack'
import { useInertiaParams } from '@/hooks/use-inertia-params'
import { type ServerErrorResponse, serverErrorResponder } from '@/lib/error'
import api from '@/lib/http'

type PageKey = 'dashboard' | 'users'

const PAGE_OPTIONS: Array<{
  key: PageKey
  label: string
  description: string
  required?: boolean
}> = [
  { key: 'dashboard', label: 'Dashboard', description: 'Overview + activity', required: true },
  { key: 'users', label: 'Users', description: 'View users and user details' },
]

function pageKeyToLabel(key: string): string {
  return PAGE_OPTIONS.find((option) => option.key === key)?.label ?? key
}

const memberColumns: Column<RawWorkspaceMember>[] = [
  { key: 'fullName', header: 'Name', cell: (row) => row.user.fullName },
  { key: 'email', header: 'Email', cell: (row) => row.user.email },
  {
    key: 'role',
    header: 'Role',
    cell: (row) => <span className='capitalize'>{row.role}</span>,
  },
  {
    key: 'pages',
    header: 'Access',
    cell: (row) => {
      if (!row.pages?.length) return <span className='text-sm text-muted-foreground'>All</span>
      const label = row.pages.map((key) => pageKeyToLabel(key)).join(', ')
      return <span className='text-sm text-muted-foreground'>{label}</span>
    },
  },
  {
    key: 'createdAt',
    header: 'Joined',
    cell: (row) => (row.createdAt ? new Date(row.createdAt).toLocaleDateString() : '—'),
  },
]

export default function AdminTeamsPage() {
  const queryClient = useQueryClient()
  const [inviteEmail, setInviteEmail] = useState('')
  const [invitePages, setInvitePages] = useState<PageKey[]>(PAGE_OPTIONS.map((o) => o.key))

  const { query, searchTable, changePage, changeRows } = useInertiaParams()
  const [membersSearch, setMembersSearch] = useState<string>('')

  useEffect(() => {
    setMembersSearch(typeof query.search === 'string' ? query.search : '')
  }, [query.search])

  const teamsQuery = useQuery({
    queryKey: ['admin-team'],
    queryFn: async () => {
      const res = await api.get<{ data: { teams: RawWorkspace[] } }>('/teams', {
        params: { kind: 'admin' },
      })
      return res.data.data.teams
    },
  })

  const teams = teamsQuery.data ?? []
  const adminTeam = teams[0] ?? null

  // Reset list state when switching (shouldn't happen, but keep safe)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const adminTeamId = adminTeam?.id || ''

  const {
    data: membersData,
    isError: membersIsError,
    isLoading,
  } = useQuery({
    queryKey: ['admin-team-members', query],
    enabled: Boolean(adminTeamId),
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<RawWorkspaceMember>>(
        `/teams/${adminTeamId}/members`,
        {
          params: query,
        },
      )
      return res.data
    },
  })

  const inviteMutation = useMutation({
    mutationFn: (payload: { teamId: string; email: string; pages: PageKey[] }) =>
      api.post(`/teams/${payload.teamId}/invitations`, {
        email: payload.email,
        pages: payload.pages,
      }),
    onSuccess: async () => {
      setInviteEmail('')
      setInvitePages(PAGE_OPTIONS.map((o) => o.key))
      toast.success('Invite sent successfully')
      await queryClient.invalidateQueries({
        queryKey: ['admin-team-invitations', adminTeamId],
      })
    },
    onError: (err: ServerErrorResponse) => {
      toast.error(serverErrorResponder(err) || 'Failed to send invite', {
        description: 'Please try again.',
      })
    },
  })

  const toggleInvitePage = (key: PageKey, next: boolean) => {
    if (key === 'dashboard') return
    setInvitePages((prev) => {
      const set = new Set(prev)
      if (next) set.add(key)
      else set.delete(key)
      set.add('dashboard')
      return Array.from(set)
    })
  }

  return (
    <DashboardLayout>
      <Head title='Teams' />
      <div className='space-y-6'>
        <PageHeader
          title='Team members'
          description='Invite members and control which areas they can access.'
          actions={
            <BaseModal
              title='Invite member'
              description='Select the areas this person can access, then send the invite.'
              trigger={
                <Button
                  leftIcon={<Plus className='h-4 w-4' />}
                  isLoading={inviteMutation.isPending}
                  loadingText='Sending invite...'>
                  Invite member
                </Button>
              }
              primaryText='Send invite'
              secondaryText='Cancel'
              primaryVariant='default'
              secondaryVariant='outline'
              isLoading={inviteMutation.isPending}
              primaryDisabled={!inviteEmail.trim() || !adminTeam}
              onSecondaryAction={() => {
                setInviteEmail('')
                setInvitePages(PAGE_OPTIONS.map((o) => o.key))
              }}
              onPrimaryAction={async () => {
                if (!adminTeam) return
                const email = inviteEmail.trim()
                if (!email) return
                inviteMutation.mutate({
                  teamId: adminTeam.id,
                  email,
                  pages: invitePages,
                })
              }}
              className='max-w-2xl'>
              {teamsQuery.isLoading ? (
                <div className='text-sm text-muted-foreground py-4'>Loading teams…</div>
              ) : teamsQuery.isError ? (
                <Alert variant='destructive'>
                  <AlertDescription>Failed to load team.</AlertDescription>
                </Alert>
              ) : adminTeam ? (
                <Stack spacing={4}>
                  <div className='space-y-2'>
                    <Label htmlFor='inviteEmail'>Invite by email</Label>
                    <Input
                      id='inviteEmail'
                      type='email'
                      placeholder='staff@company.com'
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                    />
                  </div>

                  <div className='space-y-2'>
                    <Label>Page access</Label>
                    <div className='grid gap-2 rounded-lg border border-border p-3'>
                      {PAGE_OPTIONS.map((opt) => {
                        const checked = invitePages.includes(opt.key)
                        const disabled = Boolean(opt.required)
                        return (
                          <HStack key={opt.key} spacing={3} align='start'>
                            <Checkbox
                              checked={checked}
                              disabled={disabled}
                              onCheckedChange={(v) => toggleInvitePage(opt.key, v)}
                            />
                            <div className='min-w-0'>
                              <div className='text-sm font-medium'>{opt.label}</div>
                              <div className='text-xs text-muted-foreground'>{opt.description}</div>
                            </div>
                          </HStack>
                        )
                      })}
                    </div>
                    <p className='text-xs text-muted-foreground'>
                      Dashboard is always included so invitees have a landing page.
                    </p>
                  </div>
                </Stack>
              ) : (
                <div className='text-sm text-muted-foreground py-4'>
                  Team is initializing. Refresh this page in a moment.
                </div>
              )}
            </BaseModal>
          }
        />
        <PendingInvitations teamId={adminTeamId} pageKeyToLabel={pageKeyToLabel} />
        <AppCard title='Team members' description='Members with access.'>
          {membersIsError ? (
            <Alert variant='destructive'>
              <AlertDescription>Failed to load team members.</AlertDescription>
            </Alert>
          ) : (
            <DataTable
              columns={memberColumns}
              data={membersData?.data ?? []}
              searchable
              searchPlaceholder='Search team members...'
              searchValue={membersSearch}
              onSearchChange={(value) => {
                setMembersSearch(value)
                searchTable(value)
              }}
              emptyMessage='No members found'
              loading={isLoading}
              pagination={
                membersData?.meta
                  ? {
                      page: membersData.meta.currentPage,
                      pageSize: membersData.meta.perPage,
                      total: membersData.meta.total,
                      onPageChange: (p) => changePage(p),
                      onPageSizeChange: (pageSize) => {
                        changeRows(pageSize)
                      },
                    }
                  : undefined
              }
            />
          )}
        </AppCard>
      </div>
    </DashboardLayout>
  )
}
