import { http } from "./client"
import type {
    CheckInResult,
    EventDetail,
    EventLite,
    SessionDetail,
} from "@/types/api"

export const EventsApi = {
    async list(): Promise<{ events: EventLite[] }> {
        const res = await http.get("/api/mobile/v1/events")
        return res.data
    },

    async detail(eventId: string): Promise<EventDetail> {
        const res = await http.get(`/api/mobile/v1/events/${eventId}`)
        return res.data
    },

    async eventStats(eventId: string) {
        const res = await http.get(`/api/mobile/v1/events/${eventId}/stats`)
        return res.data as { stats: EventDetail["stats"] }
    },

    async scanForEvent(input: {
        eventId: string
        qr: string
        gateId: string | null
    }): Promise<CheckInResult> {
        const res = await http.post(
            `/api/mobile/v1/events/${input.eventId}/check-in`,
            { qr: input.qr, gateId: input.gateId },
            { validateStatus: () => true }
        )
        return res.data as CheckInResult
    },

    async sessionDetail(sessionId: string): Promise<SessionDetail> {
        const res = await http.get(`/api/mobile/v1/sessions/${sessionId}`)
        return res.data
    },

    async sessionStats(sessionId: string) {
        const res = await http.get(`/api/mobile/v1/sessions/${sessionId}/stats`)
        return res.data as { stats: SessionDetail["stats"] }
    },

    async scanForSession(input: {
        sessionId: string
        qr: string
        gateId: string | null
    }): Promise<CheckInResult> {
        const res = await http.post(
            `/api/mobile/v1/sessions/${input.sessionId}/check-in`,
            { qr: input.qr, gateId: input.gateId },
            { validateStatus: () => true }
        )
        return res.data as CheckInResult
    },
}
