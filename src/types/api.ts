/**
 * Types mirror the web app's src/lib/security-checkin.types.ts.
 * Keep in sync manually (or extract into a shared package later).
 */

export interface SecurityUserPublic {
    id: string
    organization_id: string
    username: string
    full_name: string
    phone: string | null
    is_active: boolean
    must_change_password: boolean
    last_login_at: string | null
    created_by: string | null
    created_at: string
    updated_at: string
}

export interface AuthTokens {
    accessToken: string
    refreshToken: string
    expiresIn: string
}

export interface LoginResponse {
    user: SecurityUserPublic
    tokens: AuthTokens
}

export interface EventLite {
    id: string
    name: string
    description: string | null
    start_date: string | null
    end_date: string | null
    status: string | null
}

export interface Gate {
    id: string
    event_id: string
    name: string
    description: string | null
    is_active: boolean
    created_at: string
    updated_at: string
}

export type SessionAccessMode = "public" | "restricted"

export interface SessionLite {
    id: string
    event_id: string
    title: string
    description: string | null
    date: string | null
    start_time: string | null
    end_time: string | null
    access_mode: SessionAccessMode
    room_id: string | null
    track: string | null
}

export interface SecurityAssignment {
    id: string
    security_user_id: string
    event_id: string
    gate_id: string | null
    session_id: string | null
    created_by: string | null
    created_at: string
}

export interface CheckInStats {
    total: number
    checkedIn: number
    pending: number
}

export type CheckInScope = "event" | "session"

export type CheckInOutcome =
    | "admitted"
    | "denied_invalid_signature"
    | "denied_unknown_submission"
    | "denied_wrong_event"
    | "denied_not_approved"
    | "denied_not_in_session_roster"
    | "denied_inactive_gate"
    | "duplicate_already_checked_in"

export interface CheckInResult {
    success: boolean
    outcome: CheckInOutcome
    message: string
    scope: CheckInScope
    attendee?: {
        submission_id: string
        name: string | null
        email: string | null
        status: string
    }
    checkin?: {
        checked_in_at: string
        gate_id: string | null
        gate_name: string | null
        session_id: string | null
    }
    existing_checkin?: {
        checked_in_at: string
        gate_name: string | null
    }
    stats?: CheckInStats
}

export interface EventDetail {
    event: EventLite & { organization_id: string }
    gates: Gate[]
    sessions: SessionLite[]
    stats: CheckInStats
    sessionStats: Record<string, CheckInStats>
    assignments: SecurityAssignment[]
    myScope: {
        isEventWide: boolean
        assignedGateIds: (string | null)[]
        assignedSessionIds: (string | null)[]
    }
}

export interface SessionDetail {
    session: SessionLite
    stats: CheckInStats
}
