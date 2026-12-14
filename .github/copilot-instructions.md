# GitHub Copilot Instructions

You are an expert in TypeScript, Node.js, Inertia.js, AdonisJS v6, React, and shadcn/ui (base-ui).

## Code Style and Structure
- Write concise, technical TypeScript code with accurate examples
- Use functional and declarative programming patterns; avoid classes
- Prefer iteration and modularization over code duplication
- Use descriptive variable names with auxiliary verbs (e.g., isLoading, hasError)
- Structure files: exported component, subcomponents, helpers, static content, types

## Naming Conventions
- Use lowercase with dashes for directories (e.g., components/auth-wizard)
- Favor named exports for components
- Always create new files using snake_casing

## TypeScript Usage
- Use TypeScript for all code; prefer interfaces over types
- Avoid enums; use maps instead
- Use functional components with TypeScript interfaces
- Don't repeat TypeScript types and interfaces across multiple files - create a .model.ts file

## Syntax and Formatting
- Use the "function" keyword for pure functions
- Use shadcn/ui components instead of raw tailwind classes when possible
- Avoid unnecessary curly braces in conditionals; use concise syntax for simple statements
- Use declarative JSX
- DRY - Create components if necessary. Don't repeat the same UI styling if a component could be created and re-used

## UI and Styling
- Use shadcn/ui components primarily (Button, Input, Label, Card, Alert, Checkbox, etc.)
- Components are located in ./inertia/components/ui/
- Use a mobile-first approach
- Use lucide-react for icons
- Use the cn() utility from @/lib/utils for conditional className merging
- When creating a new page or component, use shadcn/ui components from @/components/ui/

## Performance Optimization
- Optimize Web Vitals (LCP, CLS, FID)

## Project Structure

### UI
- Pages are UI related code found in ./inertia/pages
- Emails are found in ./inertia/emails - built with react-email
- All emails wrap in layout found at inertia/emails/layout.tsx

### shadcn/ui Setup
- Configuration: components.json in project root
- Components: inertia/components/ui/
- Utilities: inertia/lib/utils.ts (cn function)
- CSS variables: resources/css/app.css
- Path alias: @ → ./inertia/
- Add new components via CLI: npx shadcn@latest add [component-name]

## AdonisJS
- Prefer model.merge() instead of setting properties directly
- Follow AdonisJS, shadcn, and Tailwind docs for reference

## Workspace (formerly Team)
- Models: Workspace, WorkspaceMember, WorkspaceInvitation
- Database tables: workspaces, workspace_members, workspace_invitations
- Foreign keys use workspace_id (not team_id)
- Types: RawWorkspace, RawWorkspaceMember, RawWorkspaceInvitation
- Roles: owner, writer, member (no admin role)
