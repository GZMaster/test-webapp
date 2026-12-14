import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './card'

export interface AppCardProps {
  /** Card title. Omit with hideHeader for content-only cards. */
  title?: string
  /** Optional description under the title. */
  description?: React.ReactNode
  /** Icon or element shown before the title in the header. */
  titleIcon?: React.ReactNode
  /** Element shown on the right side of the header (e.g. Badge, Button). */
  headerActions?: React.ReactNode
  /** Main content. */
  children: React.ReactNode
  /** Optional footer content. */
  footer?: React.ReactNode
  /** Optional content rendered above the header (e.g. image). */
  top?: React.ReactNode
  /** When true, no header is rendered. Use with title/description undefined for content-only cards. */
  hideHeader?: boolean
  className?: string
  headerClassName?: string
  contentClassName?: string
  titleClassName?: string
  descriptionClassName?: string
}

export function AppCard({
  title,
  description,
  titleIcon,
  headerActions,
  children,
  footer,
  top,
  hideHeader = false,
  className,
  headerClassName,
  contentClassName,
  titleClassName,
  descriptionClassName,
}: AppCardProps) {
  const showHeader = !hideHeader && (title != null || description != null || headerActions != null)

  return (
    <Card className={className}>
      {top}
      {showHeader && (
        <CardHeader className={headerClassName}>
          {(title != null || titleIcon != null || headerActions != null) && (
            <div className='flex flex-row items-center justify-between space-y-0 gap-2'>
              <div className='flex items-center gap-2 min-w-0'>
                {titleIcon}
                {title != null && title !== '' && (
                  <CardTitle className={titleClassName}>{title}</CardTitle>
                )}
              </div>
              {headerActions}
            </div>
          )}
          {description != null && description !== '' && (
            <CardDescription className={descriptionClassName}>{description}</CardDescription>
          )}
        </CardHeader>
      )}
      <CardContent className={contentClassName}>{children}</CardContent>
      {footer != null && <CardFooter>{footer}</CardFooter>}
    </Card>
  )
}
