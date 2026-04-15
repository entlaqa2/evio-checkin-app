import { useMemo, useState } from "react"
import {
    Alert,
    FlatList,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native"
import { Stack, useLocalSearchParams, useRouter } from "expo-router"
import { useQuery } from "@tanstack/react-query"
import {
    ChevronRight,
    DoorOpen,
    Globe2,
    Lock,
    ScanLine,
} from "lucide-react-native"

import { EventsApi } from "@/api/events"
import { Card } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { StatChip } from "@/components/ui/StatChip"
import { useScanContext } from "@/state/scan-context-store"
import { colors, radius, spacing } from "@/theme/colors"
import type {
    EventDetail,
    Gate,
    SessionLite,
    SecurityAssignment,
} from "@/types/api"

export default function EventHomeScreen() {
    const params = useLocalSearchParams<{ eventId: string }>()
    const eventId = params.eventId as string
    const router = useRouter()

    const [selectedGateId, setSelectedGateId] = useState<string | null>(null)

    const detail = useQuery<EventDetail>({
        queryKey: ["event-detail", eventId],
        queryFn: () => EventsApi.detail(eventId),
        refetchInterval: 15000,
        enabled: !!eventId,
    })

    const allowedGates = useMemo(() => {
        if (!detail.data) return [] as Gate[]
        return filterGatesByAssignments(detail.data.gates, detail.data.assignments)
    }, [detail.data])

    const allowedSessions = useMemo(() => {
        if (!detail.data) return [] as SessionLite[]
        return filterSessionsByAssignments(detail.data.sessions, detail.data.assignments)
    }, [detail.data])

    const setEventMode = useScanContext((s) => s.setEventMode)
    const setSessionMode = useScanContext((s) => s.setSessionMode)

    function scanEvent() {
        if (!detail.data) return
        if (allowedGates.length > 1 && !selectedGateId && !hasEventWideAssignment(detail.data.assignments)) {
            Alert.alert("Choose a gate", "Select a gate below before scanning.")
            return
        }
        const gate = allowedGates.find((g) => g.id === selectedGateId) ?? null
        setEventMode({
            eventId,
            eventTitle: detail.data.event.name,
            gateId: gate?.id ?? null,
            gateName: gate?.name ?? null,
        })
        router.push(`/(app)/events/${eventId}/scan`)
    }

    function scanSession(session: SessionLite) {
        if (!detail.data) return
        const gate = allowedGates.find((g) => g.id === selectedGateId) ?? null
        setSessionMode({
            eventId,
            eventTitle: detail.data.event.name,
            sessionId: session.id,
            sessionTitle: session.title,
            gateId: gate?.id ?? null,
            gateName: gate?.name ?? null,
        })
        router.push(`/(app)/events/${eventId}/scan`)
    }

    const stats = detail.data?.stats

    return (
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
            <Stack.Screen
                options={{
                    title: detail.data?.event.name ?? "Event",
                }}
            />
            <ScrollView
                contentContainerStyle={styles.container}
                refreshControl={
                    <RefreshControl
                        refreshing={detail.isFetching && !detail.isLoading}
                        onRefresh={() => detail.refetch()}
                        tintColor={colors.primary}
                    />
                }
            >
                {/* Stats */}
                <Card>
                    <Text style={styles.sectionTitle}>Event check-ins</Text>
                    <View style={styles.statsRow}>
                        <StatChip label="Total" value={stats?.total ?? "—"} />
                        <StatChip
                            label="Checked in"
                            value={stats?.checkedIn ?? "—"}
                            tone="success"
                        />
                        <StatChip
                            label="Pending"
                            value={stats?.pending ?? "—"}
                            tone="warning"
                        />
                    </View>
                </Card>

                {/* Gate picker */}
                {allowedGates.length > 0 && (
                    <View style={{ gap: spacing.sm }}>
                        <Text style={styles.sectionLabel}>Your gate</Text>
                        <FlatList
                            data={allowedGates}
                            horizontal
                            keyExtractor={(g) => g.id}
                            contentContainerStyle={{ gap: spacing.sm, paddingVertical: 4 }}
                            showsHorizontalScrollIndicator={false}
                            renderItem={({ item }) => {
                                const active = selectedGateId === item.id
                                return (
                                    <Pressable
                                        onPress={() =>
                                            setSelectedGateId(active ? null : item.id)
                                        }
                                        style={[
                                            styles.gateChip,
                                            active ? styles.gateChipActive : null,
                                        ]}
                                    >
                                        <DoorOpen
                                            size={14}
                                            color={active ? "#fff" : colors.navy}
                                        />
                                        <Text
                                            style={[
                                                styles.gateChipText,
                                                active ? { color: "#fff" } : null,
                                            ]}
                                        >
                                            {item.name}
                                        </Text>
                                    </Pressable>
                                )
                            }}
                        />
                    </View>
                )}

                {/* Scan event entry */}
                <Card>
                    <Text style={styles.sectionTitle}>Event gate</Text>
                    <Text style={styles.helper}>
                        Any approved attendee will be admitted. First session scan auto-marks
                        event check-in.
                    </Text>
                    <Button
                        title="Start scanning — Event entry"
                        onPress={scanEvent}
                        fullWidth
                        style={{ marginTop: spacing.md }}
                    />
                </Card>

                {/* Sessions list */}
                <View style={{ gap: spacing.sm }}>
                    <Text style={styles.sectionLabel}>Sessions</Text>
                    {allowedSessions.length === 0 ? (
                        <Text style={styles.empty}>
                            No sessions you're assigned to scan.
                        </Text>
                    ) : (
                        allowedSessions.map((s) => (
                            <Pressable key={s.id} onPress={() => scanSession(s)}>
                                <Card style={styles.sessionCard}>
                                    <View style={{ flex: 1, gap: 4 }}>
                                        <Text style={styles.sessionTitle}>{s.title}</Text>
                                        <View style={styles.metaRow}>
                                            {s.access_mode === "restricted" ? (
                                                <Lock size={12} color={colors.warning} />
                                            ) : (
                                                <Globe2 size={12} color={colors.success} />
                                            )}
                                            <Text style={styles.meta}>
                                                {s.access_mode === "restricted"
                                                    ? "Restricted — roster only"
                                                    : "Public — any approved attendee"}
                                            </Text>
                                        </View>
                                        {(s.date || s.start_time) && (
                                            <Text style={styles.metaSmall}>
                                                {[s.date, s.start_time].filter(Boolean).join(" · ")}
                                            </Text>
                                        )}
                                    </View>
                                    <View style={styles.scanBtn}>
                                        <ScanLine size={16} color={colors.primary} />
                                        <ChevronRight size={16} color={colors.primary} />
                                    </View>
                                </Card>
                            </Pressable>
                        ))
                    )}
                </View>
            </ScrollView>
        </View>
    )
}

// ----------------------------------------------------------------------------
// helpers
// ----------------------------------------------------------------------------
function hasEventWideAssignment(assignments: SecurityAssignment[]): boolean {
    return assignments.some((a) => a.gate_id === null && a.session_id === null)
}

function filterGatesByAssignments(gates: Gate[], assignments: SecurityAssignment[]): Gate[] {
    // Event-wide OR any gate-targeted assignments determine which gates to show.
    if (hasEventWideAssignment(assignments)) return gates.filter((g) => g.is_active)
    const allowed = new Set(
        assignments.filter((a) => a.gate_id).map((a) => a.gate_id as string)
    )
    return gates.filter((g) => g.is_active && allowed.has(g.id))
}

function filterSessionsByAssignments(
    sessions: SessionLite[],
    assignments: SecurityAssignment[]
): SessionLite[] {
    if (hasEventWideAssignment(assignments)) return sessions
    const allowed = new Set(
        assignments.filter((a) => a.session_id).map((a) => a.session_id as string)
    )
    if (allowed.size === 0) {
        // User has gate-only assignments; still show all sessions in case they scan
        // for session context at that gate.
        return sessions
    }
    return sessions.filter((s) => allowed.has(s.id))
}

// ----------------------------------------------------------------------------
const styles = StyleSheet.create({
    container: {
        padding: spacing.xl,
        gap: spacing.lg,
    },
    sectionTitle: {
        fontSize: 15,
        fontWeight: "700",
        color: colors.navy,
        marginBottom: spacing.sm,
    },
    sectionLabel: {
        fontSize: 12,
        color: colors.textMuted,
        fontWeight: "600",
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
    helper: {
        fontSize: 13,
        color: colors.textMuted,
    },
    statsRow: {
        flexDirection: "row",
        gap: spacing.sm,
    },
    gateChip: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: spacing.md,
        paddingVertical: 8,
        borderRadius: radius.full,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    gateChipActive: {
        borderColor: colors.navy,
        backgroundColor: colors.navy,
    },
    gateChipText: {
        fontSize: 13,
        fontWeight: "600",
        color: colors.navy,
    },
    sessionCard: {
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.md,
    },
    sessionTitle: {
        fontSize: 15,
        fontWeight: "700",
        color: colors.navy,
    },
    metaRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    meta: {
        fontSize: 12,
        color: colors.textMuted,
    },
    metaSmall: {
        fontSize: 11,
        color: colors.textMuted,
    },
    scanBtn: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
    },
    empty: {
        fontSize: 13,
        color: colors.textMuted,
        padding: spacing.lg,
    },
})
