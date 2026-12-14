import { useQuery } from '@tanstack/react-query'
import type { RawWorkspaceInvitation } from '#types/model-types'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AppCard } from '@/components/ui/app-card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import api from '@/lib/http'

interface PendingInvitationsProps {
  teamId: string
  pageKeyToLabel: (key: string) => string
}

export function PendingInvitations({ teamId, pageKeyToLabel }: PendingInvitationsProps) {
  const {
    data: invitations,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['workspace-invitations', teamId],
    enabled: Boolean(teamId),
    queryFn: async () => {
      const res = await api.get<RawWorkspaceInvitation[]>(`/teams/${teamId}/invitations`)
      return res.data
    },
  })

  if (isLoading || !teamId) return null
  if (isError) {
    return (
      <AppCard title='Pending invitations' description='Invitations waiting for acceptance.'>
        <Alert variant='destructive'>
          <AlertDescription>Failed to load pending invitations.</AlertDescription>
        </Alert>
      </AppCard>
    )
  }

  if (!invitations?.length) return null

  return (
    <AppCard title='Pending invitations' description='Invitations waiting for acceptance.'>
      <div className='overflow-x-auto'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Access</TableHead>
              <TableHead>Invited by</TableHead>
              <TableHead>Invited</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invitations.map((invitation) => {
              const invitedByName =
                invitation.invitedBy?.fullName || invitation.invitedBy?.email || '—'

              return (
                <TableRow key={invitation.id}>
                  <TableCell className='font-medium'>{invitation.email}</TableCell>
                  <TableCell>
                    <span className='capitalize'>{invitation.role}</span>
                  </TableCell>
                  <TableCell>
                    {!invitation.pages?.length ? (
                      <span className='text-sm text-muted-foreground'>All</span>
                    ) : (
                      <span className='text-sm text-muted-foreground'>
                        {invitation.pages.map((key) => pageKeyToLabel(key)).join(', ')}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className='text-muted-foreground'>{invitedByName}</TableCell>
                  <TableCell className='text-muted-foreground'>
                    {invitation.createdAt
                      ? new Date(invitation.createdAt).toLocaleDateString()
                      : '—'}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </AppCard>
  )
}
