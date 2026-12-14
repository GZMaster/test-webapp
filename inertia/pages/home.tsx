import type { SharedProps } from '@adonisjs/inertia/types'
import { Head, Link } from '@inertiajs/react'
import {
  ArrowRight,
  CheckCircle2,
  Mail,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from 'lucide-react'
import { PublicLayout } from '@/components/layouts/public'
import { AppCard } from '@/components/ui/app-card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { HStack } from '@/components/ui/hstack'
import { SimpleGrid } from '@/components/ui/simplegrid'
import { Stack } from '@/components/ui/stack'

export default function Home(props: SharedProps) {
  const isLoggedIn = props.isLoggedIn

  return (
    <PublicLayout>
      <Head title='Home' />

      <section className='relative overflow-hidden'>
        <div className='max-w-screen-xl mx-auto px-6 py-16 sm:py-24'>
          <SimpleGrid cols={{ base: 1, lg: 2 }} spacing={10} className='items-center'>
            <Stack spacing={6}>
              <Badge variant='secondary' className='w-fit gap-1'>
                <Sparkles className='h-3.5 w-3.5' />
                Production-ready starter
              </Badge>

              <h1 className='text-4xl font-bold tracking-tight sm:text-5xl'>
                Ship faster with a
                <span className='text-primary'> beautiful full-stack foundation</span>
              </h1>

              <p className='max-w-2xl text-base text-muted-foreground sm:text-lg'>
                AdonisJS + Inertia + React with auth, teams, auditing, and notifications.
                Start from real features and focus on your product.
              </p>

              <HStack spacing={3} className='flex-col sm:flex-row sm:items-center'>
                {isLoggedIn ? (
                  <>
                    <Button size='lg' asChild rightIcon={<ArrowRight className='h-4 w-4' />}>
                      <Link href='/dashboard'>Open dashboard</Link>
                    </Button>
                  </>
                ) : (
                  <>
                    <Button size='lg' asChild rightIcon={<ArrowRight className='h-4 w-4' />}>
                      <Link href='/login'>Get started</Link>
                    </Button>
                    <Button
                      size='lg'
                      variant='outline'
                      asChild
                      leftIcon={<Mail className='h-4 w-4' />}>
                      <Link href='/contact'>Contact</Link>
                    </Button>
                  </>
                )}
              </HStack>

              <HStack spacing={2} wrap>
                <Badge variant='outline'>Auth + 2FA</Badge>
                <Badge variant='outline'>Teams + invites</Badge>
                <Badge variant='outline'>Audits + notifications</Badge>
                <Badge variant='outline'>Dashboard</Badge>
              </HStack>
            </Stack>

            <AppCard
              className='border-primary/20 bg-card/90 backdrop-blur-sm'
              title='What you get'
              titleClassName='text-base'
              description='Core platform pieces, ready to customize.'>
              <Stack spacing={4}>
                <SimpleGrid cols={{ base: 1, sm: 3 }} spacing={3}>
                  <Metric label='Security' value='2FA + sessions' />
                  <Metric label='Collaboration' value='Teams + roles' />
                  <Metric label='Visibility' value='Audits + alerts' />
                </SimpleGrid>

                <div className='rounded-lg border border-border bg-muted/30 p-4'>
                  <Stack spacing={2}>
                    <LineItem title='Authentication and email verification' />
                    <LineItem title='Team invites with scoped access' />
                  </Stack>
                </div>
              </Stack>
            </AppCard>
          </SimpleGrid>
        </div>
      </section>

      <section className='max-w-screen-xl mx-auto px-6 pb-8 sm:pb-12'>
        <Stack spacing={2} className='mb-6'>
          <div className='text-2xl font-semibold tracking-tight'>Core modules</div>
          <div className='text-muted-foreground'>Everything needed for a serious starter app.</div>
        </Stack>

        <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing={6}>
          <FeatureCard
            icon={<ShieldCheck className='h-4 w-4' />}
            title='Security by default'
            description='Auth, session control, and two-factor authentication.'
            points={['Email verification', 'Session management']}
          />
          <FeatureCard
            icon={<UsersRound className='h-4 w-4' />}
            title='Teams and access'
            description='Invite users, assign roles, and manage membership.'
            points={['Role-based access', 'Invitation workflow']}
          />
        </SimpleGrid>
      </section>

      <section className='max-w-screen-xl mx-auto px-6 pb-16'>
        <AppCard
          className='overflow-hidden border-primary/20'
          hideHeader
          contentClassName='relative p-8 sm:p-10'>
          <div className='pointer-events-none absolute inset-0 bg-gradient-to-r from-primary/10 via-background to-accent/10' />

          <HStack
            spacing={6}
            justify='between'
            align='center'
            className='relative flex-col lg:flex-row'>
            <Stack spacing={2}>
              <div className='text-2xl font-bold tracking-tight'>Ready to build?</div>
              <div className='text-muted-foreground'>
                Use the starter as-is or tailor it to your domain.
              </div>
            </Stack>

            <HStack spacing={3} className='flex-col sm:flex-row'>
              {isLoggedIn ? (
                <Button size='lg' asChild rightIcon={<ArrowRight className='h-4 w-4' />}>
                  <Link href='/dashboard'>Open dashboard</Link>
                </Button>
              ) : (
                <Button size='lg' asChild rightIcon={<ArrowRight className='h-4 w-4' />}>
                  <Link href='/login'>Sign in</Link>
                </Button>
              )}
            </HStack>
          </HStack>
        </AppCard>
      </section>
    </PublicLayout>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className='rounded-lg border border-border bg-background/80 p-3'>
      <div className='text-xs text-muted-foreground'>{label}</div>
      <div className='mt-1 text-sm font-medium'>{value}</div>
    </div>
  )
}

function LineItem({ title }: { title: string }) {
  return (
    <HStack spacing={2} align='start' className='text-sm'>
      <CheckCircle2 className='mt-0.5 h-4 w-4 shrink-0 text-primary' />
      <span className='text-muted-foreground'>{title}</span>
    </HStack>
  )
}

function FeatureCard({
  icon,
  title,
  description,
  points,
}: {
  icon: React.ReactNode
  title: string
  description: string
  points: string[]
}) {
  return (
    <AppCard
      className='h-full transition-colors hover:border-primary/40'
      title={title}
      titleClassName='text-base'
      titleIcon={<span className='text-primary'>{icon}</span>}
      description={description}>
      <Stack spacing={2} className='text-sm text-muted-foreground'>
        {points.map((point) => (
          <HStack key={point} spacing={2} align='start'>
            <span className='mt-2 h-1.5 w-1.5 rounded-full bg-primary/70' />
            <span>{point}</span>
          </HStack>
        ))}
      </Stack>
    </AppCard>
  )
}
