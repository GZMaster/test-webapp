import { Head } from '@inertiajs/react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useFormik } from 'formik'
import { Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import type { Column, PaginatedResponse } from '#types/extra'
import type { RawWorkspace } from '#types/model-types'
import { DataTable } from '@/components/dashboard/data-table'
import { DashboardLayout } from '@/components/dashboard/layout'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AppCard } from '@/components/ui/app-card'
import { BaseModal } from '@/components/ui/base-modal'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { HStack } from '@/components/ui/hstack'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Stack } from '@/components/ui/stack'
import { type ServerErrorResponse, serverErrorResponder } from '@/lib/error'
import api from '@/lib/http'

interface TeamMemberRow {
  id: string
  fullName: string | null
  email: string | null
  role: string
  createdAt: string
}

const memberColumns: Column<TeamMemberRow>[] = [
  { key: 'fullName', header: 'Name', sortable: true },
  { key: 'email', header: 'Email', sortable: true },
  {
    key: 'role',
    header: 'Role',
    sortable: true,
    cell: (row) => <span className='capitalize'>{row.role}</span>,
  },
  {
    key: 'createdAt',
    header: 'Joined',
    sortable: true,
    cell: (row) => (row.createdAt ? new Date(row.createdAt).toLocaleDateString() : '—'),
  },
]

export default function TeamsIndex() {
  const queryClient = useQueryClient()
  const [selectedTeamId, setSelectedTeamId] = useState<string>('')
  const [membersPage, setMembersPage] = useState(1)
  const [membersPerPage, setMembersPerPage] = useState(10)
  const [membersSearch, setMembersSearch] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteCanWrite, setInviteCanWrite] = useState(false)
  const [grantAllAccessible, setGrantAllAccessible] = useState(true)
  const [selectedInviteWorkspaceIds, setSelectedInviteWorkspaceIds] = useState<string[]>([])

  const teamsQuery = useQuery({
    queryKey: ['teams'],
    queryFn: async () => {
      const res = await api.get<{ data: { teams: RawWorkspace[] } }>('/teams')
      return res.data.data.teams
    },
  })

  const teams = teamsQuery.data ?? []
  const hasTeams = teams.length > 0

  const selectedTeam = useMemo(() => {
    return teams.find((t) => t.id === selectedTeamId) ?? null
  }, [teams, selectedTeamId])

  useEffect(() => {
    if (selectedTeamId) return
    if (!teams.length) return
    setSelectedTeamId(teams[0].id)
  }, [teams, selectedTeamId])

  useEffect(() => {
    if (!teams.length || selectedInviteWorkspaceIds.length) return
    setSelectedInviteWorkspaceIds([teams[0].id])
  }, [teams, selectedInviteWorkspaceIds.length])

  useEffect(() => {
    // Reset list state when switching teams
    setMembersPage(1)
    setMembersSearch('')
  }, [selectedTeamId])

  const membersQuery = useQuery({
    queryKey: ['team-members', selectedTeamId, membersPage, membersPerPage, membersSearch],
    enabled: Boolean(selectedTeamId),
    queryFn: async () => {
      const res = await api.get<PaginatedResponse<TeamMemberRow>>(
        `/teams/${selectedTeamId}/members`,
        {
          params: {
            page: membersPage,
            perPage: membersPerPage,
            search: membersSearch || undefined,
          },
        },
      )
      return res.data
    },
  })

  const memberRows = useMemo<TeamMemberRow[]>(() => {
    return (membersQuery.data?.data ?? []).map((m) => ({
      ...m,
      fullName: m.fullName || '—',
      email: m.email || '—',
      role: m.role || 'member',
      createdAt: m.createdAt || '',
    }))
  }, [membersQuery.data?.data])

  const createTeamMutation = useMutation({
    mutationFn: async (values: { name: string }) => {
      const res = await api.post<{ data: { team: RawWorkspace } }>('/teams', values)
      return res.data.data.team
    },
    onSuccess: async (team) => {
      toast.success('Workspace created')
      await queryClient.invalidateQueries({ queryKey: ['teams'] })
      createTeamFormik.resetForm()
      setSelectedTeamId(team.id)
    },
    onError: (err: ServerErrorResponse) => {
      toast.error(serverErrorResponder(err) || 'Failed to create workspace')
    },
  })

  const inviteMutation = useMutation({
    mutationFn: (payload: {
      email: string
      canWrite: boolean
      grantAllAccessible: boolean
      workspaceIds: string[]
    }) => api.post('/teams/invitations/bulk', payload),
    onSuccess: () => {
      toast.success('Invite sent')
      setInviteEmail('')
      setInviteCanWrite(false)
      setGrantAllAccessible(true)
    },
    onError: (err: ServerErrorResponse) => {
      toast.error(serverErrorResponder(err) || 'Failed to send invite')
    },
  })

  const createTeamFormik = useFormik<{ name: string }>({
    initialValues: { name: '' },
    onSubmit: (values) => createTeamMutation.mutate(values),
  })

  return (
    <DashboardLayout>
      <Head title='Workspaces' />
      <div className='space-y-6'>
        <HStack justify='between' align='center'>
          <div>
            <h1 className='text-3xl font-bold tracking-tight'>Workspaces</h1>
            <p className='text-muted-foreground'>Create workspaces and invite people to join</p>
          </div>
          {hasTeams && (
            <BaseModal
              title='Create workspace'
              description='Workspaces let you collaborate with others inside the platform.'
              trigger={<Button leftIcon={<Plus className='h-4 w-4' />}>Create workspace</Button>}
              primaryText='Create workspace'
              secondaryText='Cancel'
              primaryVariant='default'
              secondaryVariant='outline'
              isLoading={createTeamMutation.isPending}
              primaryDisabled={createTeamMutation.isPending}
              onSecondaryAction={() => createTeamFormik.resetForm()}
              onPrimaryAction={async () => {
                createTeamFormik.handleSubmit()
              }}>
              <form onSubmit={createTeamFormik.handleSubmit}>
                <Stack spacing={4}>
                  <div className='space-y-2'>
                    <Label htmlFor='teamName'>Workspace name</Label>
                    <Input
                      id='teamName'
                      name='name'
                      value={createTeamFormik.values.name}
                      onChange={createTeamFormik.handleChange}
                      onBlur={createTeamFormik.handleBlur}
                      placeholder='Acme Inc.'
                      required
                    />
                  </div>
                </Stack>
              </form>
            </BaseModal>
          )}
        </HStack>

        {!hasTeams && (
          <AppCard
            title='Create a workspace'
            description='Workspaces let you collaborate with others inside the platform.'>
            <form onSubmit={createTeamFormik.handleSubmit} className='max-w-md'>
              <Stack spacing={4}>
                <div className='space-y-2'>
                  <Label htmlFor='name'>Workspace name</Label>
                  <Input
                    id='name'
                    name='name'
                    value={createTeamFormik.values.name}
                    onChange={createTeamFormik.handleChange}
                    onBlur={createTeamFormik.handleBlur}
                    placeholder='Acme Inc.'
                    required
                  />
                </div>

                <Button
                  type='submit'
                  isLoading={createTeamMutation.isPending}
                  loadingText='Creating…'>
                  Create workspace
                </Button>
              </Stack>
            </form>
          </AppCard>
        )}

        <AppCard
          title='Workspace'
          description={hasTeams ? 'Select a workspace and invite members.' : undefined}>
          {teamsQuery.isLoading ? (
            <div className='text-sm text-muted-foreground'>Loading workspaces…</div>
          ) : teamsQuery.isError ? (
            <Alert variant='destructive'>
              <AlertDescription>Failed to load workspaces.</AlertDescription>
            </Alert>
          ) : teams.length ? (
            <div className='space-y-6'>
              <div className='space-y-2'>
                <Label>Workspace</Label>
                <Select
                  itemToStringLabel={(teamId) => teams.find((t) => t.id === teamId)?.name ?? teamId}
                  value={selectedTeamId}
                  onValueChange={(value) => setSelectedTeamId(value ?? '')}>
                  <SelectTrigger className='w-[220px] p-2' size='default'>
                    <SelectValue placeholder='Select a workspace' />
                  </SelectTrigger>
                  <SelectContent>
                    {teams.map((team) => (
                      <SelectItem key={team.id} value={team.id}>
                        {team.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedTeam && (
                <Stack spacing={3} className='border-t border-border pt-4'>
                  <Stack spacing={1}>
                    <div className='text-sm font-medium'>Invite members</div>
                    <div className='text-sm text-muted-foreground'>
                      Invite someone into selected workspaces, or give access to all workspaces you
                      can access.
                    </div>
                  </Stack>

                  <form
                    className='max-w-2xl space-y-4'
                    onSubmit={(e) => {
                      e.preventDefault()
                      const email = inviteEmail.trim()
                      if (!email) return

                      inviteMutation.mutate({
                        email,
                        canWrite: inviteCanWrite,
                        grantAllAccessible,
                        workspaceIds: selectedInviteWorkspaceIds,
                      })
                    }}>
                    <div className='space-y-2'>
                      <Label htmlFor='invite-email'>Invite by email</Label>
                      <Input
                        id='invite-email'
                        name='email'
                        type='email'
                        placeholder='teammate@company.com'
                        required
                        value={inviteEmail}
                        onChange={(event) => setInviteEmail(event.target.value)}
                      />
                    </div>

                    <div className='space-y-2 rounded-lg border border-border p-3'>
                      <HStack spacing={3} align='start'>
                        <Checkbox
                          checked={grantAllAccessible}
                          onCheckedChange={(value) => setGrantAllAccessible(Boolean(value))}
                        />
                        <div>
                          <div className='text-sm font-medium'>
                            Give access to all my workspaces
                          </div>
                          <div className='text-xs text-muted-foreground'>
                            If disabled, pick specific workspaces below.
                          </div>
                        </div>
                      </HStack>

                      {!grantAllAccessible && (
                        <div className='grid gap-2 pt-2'>
                          {teams.map((workspace) => {
                            const checked = selectedInviteWorkspaceIds.includes(workspace.id)

                            return (
                              <HStack key={workspace.id} spacing={3} align='start'>
                                <Checkbox
                                  checked={checked}
                                  onCheckedChange={(value) => {
                                    setSelectedInviteWorkspaceIds((prev) => {
                                      const set = new Set(prev)
                                      if (value) set.add(workspace.id)
                                      else set.delete(workspace.id)
                                      return Array.from(set)
                                    })
                                  }}
                                />
                                <div className='text-sm'>{workspace.name}</div>
                              </HStack>
                            )
                          })}
                        </div>
                      )}
                    </div>

                    <HStack spacing={3} align='start'>
                      <Checkbox
                        checked={inviteCanWrite}
                        onCheckedChange={(value) => setInviteCanWrite(Boolean(value))}
                      />
                      <div>
                        <div className='text-sm font-medium'>Enable write access</div>
                        <div className='text-xs text-muted-foreground'>
                          Write access allows editing content and inviting members.
                        </div>
                      </div>
                    </HStack>

                    <Button
                      type='submit'
                      isLoading={inviteMutation.isPending}
                      loadingText='Sending…'>
                      Send invite
                    </Button>
                  </form>
                </Stack>
              )}
            </div>
          ) : (
            <div className='text-sm text-muted-foreground'>
              You don&apos;t have any workspaces yet. Create one above to get started.
            </div>
          )}
        </AppCard>

        {selectedTeam && (
          <AppCard title='Workspace members' description={`Members in ${selectedTeam.name}.`}>
            {membersQuery.isError ? (
              <Alert variant='destructive'>
                <AlertDescription>Failed to load workspace members.</AlertDescription>
              </Alert>
            ) : (
              <DataTable
                columns={memberColumns}
                data={memberRows}
                searchable
                searchPlaceholder='Search workspace members...'
                searchValue={membersSearch}
                onSearchChange={(value) => {
                  setMembersSearch(value)
                  setMembersPage(1)
                }}
                pagination={
                  membersQuery.data?.meta
                    ? {
                        page: membersQuery.data.meta.currentPage,
                        pageSize: membersQuery.data.meta.perPage,
                        total: membersQuery.data.meta.total,
                        onPageChange: (p) => setMembersPage(p),
                        onPageSizeChange: (pageSize) => {
                          setMembersPerPage(pageSize)
                          setMembersPage(1)
                        },
                      }
                    : undefined
                }
                loading={membersQuery.isFetching}
                emptyMessage='No members found'
              />
            )}
          </AppCard>
        )}
      </div>
    </DashboardLayout>
  )
}
