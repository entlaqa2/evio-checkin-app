import { create } from "zustand"

export type ScanScope = "event" | "session"

interface ScanContext {
    scope: ScanScope
    eventId: string
    eventTitle: string
    gateId: string | null
    gateName: string | null
    sessionId: string | null
    sessionTitle: string | null
}

interface ScanContextState {
    context: ScanContext | null
    setEventMode: (input: {
        eventId: string
        eventTitle: string
        gateId: string | null
        gateName: string | null
    }) => void
    setSessionMode: (input: {
        eventId: string
        eventTitle: string
        sessionId: string
        sessionTitle: string
        gateId: string | null
        gateName: string | null
    }) => void
    clear: () => void
}

export const useScanContext = create<ScanContextState>((set) => ({
    context: null,
    setEventMode: ({ eventId, eventTitle, gateId, gateName }) =>
        set({
            context: {
                scope: "event",
                eventId,
                eventTitle,
                gateId,
                gateName,
                sessionId: null,
                sessionTitle: null,
            },
        }),
    setSessionMode: ({
        eventId,
        eventTitle,
        sessionId,
        sessionTitle,
        gateId,
        gateName,
    }) =>
        set({
            context: {
                scope: "session",
                eventId,
                eventTitle,
                sessionId,
                sessionTitle,
                gateId,
                gateName,
            },
        }),
    clear: () => set({ context: null }),
}))
