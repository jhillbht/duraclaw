/**
 * SessionCardList — Full-width card layout for mobile session list.
 */

import { useNavigate } from '@tanstack/react-router'
import { Badge } from '~/components/ui/badge'
import { ScrollArea } from '~/components/ui/scroll-area'
import { cn } from '~/lib/utils'
import { useWorkspaceStore } from '~/stores/workspace'
import { DATE_GROUP_ORDER, getDateGroup } from './SessionSidebar'
import { formatTimeAgo, StatusDot } from './session-utils'
import type { SessionRecord } from './use-agent-orch-sessions'

interface SessionCardListProps {
  sessions: SessionRecord[]
  selectedSessionId: string | null
  onSelectSession: (sessionId: string) => void
  onArchiveSession?: (sessionId: string, archived: boolean) => void
  onRenameSession?: (sessionId: string, title: string) => void
  onTagSession?: (sessionId: string, tag: string | null) => void
  onForkSession?: (sessionId: string) => void
}

function KataBadge({ session }: { session: SessionRecord }) {
  const mode = session.kata_mode
  const issue = session.kata_issue
  const phase = session.kata_phase
  if (!mode) return null
  const label = [mode, issue != null ? `#${issue}` : null, phase?.toUpperCase()]
    .filter(Boolean)
    .join(' ')
  return (
    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
      {label}
    </Badge>
  )
}

export function SessionCardList({
  sessions,
  selectedSessionId,
  onSelectSession,
}: SessionCardListProps) {
  const navigate = useNavigate()
  const workspaceProjects = useWorkspaceStore((s) => s.workspaceProjects)

  const filteredSessions = sessions.filter((s) => {
    if (workspaceProjects && !workspaceProjects.includes(s.project)) return false
    if (s.archived) return false
    return true
  })

  // Group by date
  const groups = new Map<string, SessionRecord[]>()
  for (const session of filteredSessions) {
    const key = getDateGroup(session.created_at)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)?.push(session)
  }
  const sortedGroupKeys = DATE_GROUP_ORDER.filter((k) => groups.has(k))

  const handleCardClick = (sessionId: string) => {
    onSelectSession(sessionId)
    navigate({ to: '/session/$id', params: { id: sessionId } })
  }

  return (
    <ScrollArea className="flex-1">
      <ul className="space-y-4 p-4 list-none">
        {filteredSessions.length === 0 && (
          <p className="p-4 text-center text-sm text-muted-foreground">
            {sessions.length === 0 ? 'No sessions yet' : 'No sessions match your filters'}
          </p>
        )}
        {sortedGroupKeys.map((groupKey) => {
          const groupSessions = groups.get(groupKey) ?? []
          return (
            <li key={groupKey} aria-labelledby={`group-${groupKey}`}>
              <h3
                id={`group-${groupKey}`}
                className="mb-2 text-xs font-medium text-muted-foreground uppercase tracking-wide"
              >
                {groupKey}
              </h3>
              <div className="space-y-2">
                {groupSessions.map((session) => {
                  const status = session.status || 'idle'
                  const numTurns = session.num_turns ?? 0
                  const displayName = session.title || session.id.slice(0, 12)
                  return (
                    <button
                      key={session.id}
                      type="button"
                      data-session-card
                      onClick={() => handleCardClick(session.id)}
                      className={cn(
                        'w-full rounded-lg border bg-card p-3 text-left transition-colors hover:bg-accent',
                        selectedSessionId === session.id && 'border-primary bg-accent',
                      )}
                      aria-label={`${displayName}, ${status}, ${session.updated_at ? formatTimeAgo(session.updated_at) : ''}`}
                    >
                      {/* Row 1: status dot + title + time-ago */}
                      <div className="flex items-center gap-2">
                        <StatusDot status={status} numTurns={numTurns} />
                        <span className="min-w-0 flex-1 truncate font-medium text-sm">
                          {displayName}
                        </span>
                        {session.updated_at && (
                          <span className="shrink-0 text-xs text-muted-foreground">
                            {formatTimeAgo(session.updated_at)}
                          </span>
                        )}
                      </div>
                      {/* Row 2: kata badge */}
                      <div className="mt-1 pl-4">
                        <KataBadge session={session} />
                      </div>
                    </button>
                  )
                })}
              </div>
            </li>
          )
        })}
      </ul>
    </ScrollArea>
  )
}
