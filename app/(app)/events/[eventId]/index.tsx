"use client"

import { useMemo } from "react"
import {
    Platform,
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
    CalendarCheck,
    Calendar,
    ChevronRight,
    Clock,
    DoorOpen,
    Globe2,
    Lock,
    ScanLine,
    Shield,
    Users,
} from "lucide-react-native"

import { EventsApi } from "@/api/events"
import { formatDate, formatTimeRange } from "@/lib/format"
import { Skeleton } from "@/components/ui/Skeleton"
import { colors, radius, spacing } from "@/theme/colors"
import type { CheckInStats, EventDetail, Gate, SessionLite } from "@/types/api"

export default function EventHomeScreen() {
    const params = useLocalSearchParams<{ eventId: string }>()
    const eventId = params.eventId as string
    const router = useRouter()

    const detail = useQuery<EventDetail>({
        queryKey: ["event-detail", eventId],
        queryFn: () => EventsApi.detail(eventId),
        refetchInterval: 15000,
        enabled: !!eventId,
    })

    const d = detail.data
    const stats = d?.stats
    const sessions = d?.sessions ?? []
    const gates = d?.gates ?? []
    const scope = d?.myScope
    const sessionStats = d?.sessionStats ?? {}

    const activeGates = useMemo(() => gates.filter(g => g.is_active), [gates])

    // Sessions this guard cares about (assigned to, or all if event-wide)
    const mySessions = useMemo(() => {
        if (!scope) return sessions
        if (scope.isEventWide) return sessions
        if (scope.assignedSessionIds.length === 0) return sessions
        const ids = new Set(scope.assignedSessionIds)
        return sessions.filter(s => ids.has(s.id))
    }, [sessions, scope])

    const myGates = useMemo(() => {
        if (!scope) return activeGates
        if (scope.isEventWide) return activeGates
        if (scope.assignedGateIds.length === 0) return []
        const ids = new Set(scope.assignedGateIds)
        return activeGates.filter(g => ids.has(g.id))
    }, [activeGates, scope])

    const checkedInPct = stats && stats.total > 0
        ? Math.round((stats.checkedIn / stats.total) * 100)
        : 0

    const isLoading = detail.isLoading

    return (
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
            <Stack.Screen
                options={{
                    title: d?.event.name ?? "Event",
                    headerTitleStyle: { fontWeight: "800", fontSize: 17, color: colors.navy },
                }}
            />
            <ScrollView
                contentContainerStyle={s.scroll}
                refreshControl={
                    <RefreshControl
                        refreshing={detail.isFetching && !detail.isLoading}
                        onRefresh={() => detail.refetch()}
                        tintColor={colors.primary}
                    />
                }
            >
                {isLoading ? (
                    <EventSkeleton />
                ) : (
                    <>
                        {/* ── Event-level stats ────────────────────────────────────── */}
                        <View style={s.card}>
                            <View style={[s.cardBand, { backgroundColor: colors.primary }]} />
                            <View style={s.cardBody}>
                                <View style={s.cardHeader}>
                                    <Users size={16} color={colors.primary} />
                                    <Text style={s.cardTitle}>Event Check-in</Text>
                                </View>

                                {/* Big number row */}
                                <View style={s.bigRow}>
                                    <View style={s.bigCol}>
                                        <Text style={s.bigNum}>{stats?.checkedIn ?? "—"}</Text>
                                        <Text style={s.bigLabel}>Checked In</Text>
                                    </View>
                                    <View style={s.bigDivider} />
                                    <View style={s.bigCol}>
                                        <Text style={[s.bigNum, { color: colors.textMuted }]}>
                                            {stats?.total ?? "—"}
                                        </Text>
                                        <Text style={s.bigLabel}>Registered</Text>
                                    </View>
                                </View>

                                {/* Progress bar */}
                                <View style={s.progressTrack}>
                                    <View
                                        style={[
                                            s.progressFill,
                                            { width: `${Math.min(checkedInPct, 100)}%` },
                                        ]}
                                    />
                                </View>
                                <Text style={s.progressText}>
                                    {checkedInPct}% checked in
                                    {stats ? ` · ${stats.pending} pending` : ""}
                                </Text>
                            </View>
                        </View>

                        {/* ── My assignment scope ──────────────────────────────────── */}
                        <View style={s.card}>
                            <View style={[s.cardBand, { backgroundColor: colors.navy }]} />
                            <View style={s.cardBody}>
                                <View style={s.cardHeader}>
                                    <Shield size={16} color={colors.navy} />
                                    <Text style={s.cardTitle}>My Assignment</Text>
                                </View>

                                {scope?.isEventWide ? (
                                    <View style={s.scopeBadge}>
                                        <Text style={s.scopeBadgeText}>Event-wide access</Text>
                                    </View>
                                ) : (
                                    <View style={{ gap: 8 }}>
                                        {myGates.length > 0 && (
                                            <View style={{ gap: 4 }}>
                                                <Text style={s.scopeLabel}>Gates</Text>
                                                <View style={s.chipRow}>
                                                    {myGates.map(g => (
                                                        <View key={g.id} style={s.chip}>
                                                            <DoorOpen size={12} color={colors.navy} />
                                                            <Text style={s.chipText}>{g.name}</Text>
                                                        </View>
                                                    ))}
                                                </View>
                                            </View>
                                        )}
                                        {mySessions.length > 0 && mySessions.length < sessions.length && (
                                            <View style={{ gap: 4 }}>
                                                <Text style={s.scopeLabel}>Sessions</Text>
                                                <View style={s.chipRow}>
                                                    {mySessions.map(ses => (
                                                        <View key={ses.id} style={s.chip}>
                                                            <CalendarCheck size={12} color={colors.navy} />
                                                            <Text style={s.chipText}>{ses.title}</Text>
                                                        </View>
                                                    ))}
                                                </View>
                                            </View>
                                        )}
                                        {myGates.length === 0 && scope?.assignedSessionIds.length === 0 && (
                                            <Text style={s.scopeLabel}>All gates & sessions</Text>
                                        )}
                                    </View>
                                )}
                            </View>
                        </View>

                        {/* ── Sessions with per-session stats ─────────────────────── */}
                        {mySessions.length > 0 && (
                            <View style={{ gap: spacing.sm }}>
                                <Text style={s.sectionHead}>Sessions</Text>
                                {mySessions.map(ses => {
                                    const ss = sessionStats[ses.id]
                                    const pct = ss && ss.total > 0 ? Math.round((ss.checkedIn / ss.total) * 100) : 0
                                    return (
                                        <View key={ses.id} style={s.sessionCard}>
                                            <View style={s.sessionTop}>
                                                <View style={{ flex: 1, gap: 4 }}>
                                                    <Text style={s.sessionTitle}>{ses.title}</Text>
                                                    <View style={s.sessionMeta}>
                                                        {ses.access_mode === "restricted" ? (
                                                            <View style={s.sessionTag}>
                                                                <Lock size={10} color="#92400E" />
                                                                <Text style={[s.sessionTagText, { color: "#92400E" }]}>Restricted</Text>
                                                            </View>
                                                        ) : (
                                                            <View style={[s.sessionTag, { backgroundColor: "#F0FDF4" }]}>
                                                                <Globe2 size={10} color="#166534" />
                                                                <Text style={[s.sessionTagText, { color: "#166534" }]}>Public</Text>
                                                            </View>
                                                        )}
                                                        {ses.start_time && (
                                                            <View style={s.sessionMetaItem}>
                                                                <Clock size={11} color={colors.textMuted} />
                                                                <Text style={s.sessionMetaText}>
                                                                    {formatTimeRange(ses.start_time, ses.end_time)}
                                                                </Text>
                                                            </View>
                                                        )}
                                                        {ses.date && (
                                                            <View style={s.sessionMetaItem}>
                                                                <Calendar size={11} color={colors.textMuted} />
                                                                <Text style={s.sessionMetaText}>{formatDate(ses.date)}</Text>
                                                            </View>
                                                        )}
                                                    </View>
                                                </View>
                                            </View>

                                            {/* Session stats mini-bar */}
                                            {ss && (
                                                <View style={s.sessionStatsWrap}>
                                                    <View style={s.sessionStatsRow}>
                                                        <MiniStat label="In" value={ss.checkedIn} color={colors.success} />
                                                        <MiniStat label="Pending" value={ss.pending} color={colors.warning} />
                                                        <MiniStat label="Total" value={ss.total} color={colors.navy} />
                                                    </View>
                                                    <View style={s.miniProgressTrack}>
                                                        <View style={[s.miniProgressFill, { width: `${Math.min(pct, 100)}%` }]} />
                                                    </View>
                                                </View>
                                            )}
                                        </View>
                                    )
                                })}
                            </View>
                        )}

                        {/* ── Gates overview ──────────────────────────────────────── */}
                        {activeGates.length > 0 && (
                            <View style={{ gap: spacing.sm }}>
                                <Text style={s.sectionHead}>Gates</Text>
                                <View style={s.gatesGrid}>
                                    {activeGates.map(g => {
                                        const isMine = scope?.isEventWide || scope?.assignedGateIds.includes(g.id)
                                        return (
                                            <View key={g.id} style={[s.gateCard, isMine && s.gateCardMine]}>
                                                <DoorOpen size={18} color={isMine ? colors.primary : colors.textMuted} />
                                                <Text style={[s.gateName, isMine && { color: colors.navy }]}>{g.name}</Text>
                                                {g.description && (
                                                    <Text style={s.gateDesc} numberOfLines={1}>{g.description}</Text>
                                                )}
                                                {isMine && (
                                                    <View style={s.myBadge}>
                                                        <Text style={s.myBadgeText}>You</Text>
                                                    </View>
                                                )}
                                            </View>
                                        )
                                    })}
                                </View>
                            </View>
                        )}

                        {/* ── Scan CTA ────────────────────────────────────────────── */}
                        <Pressable
                            style={({ pressed }) => [s.scanBtn, pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }]}
                            onPress={() => router.push(`/(app)/events/${eventId}/scan`)}
                        >
                            <View style={s.scanBtnIcon}>
                                <ScanLine size={22} color="#fff" />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={s.scanBtnTitle}>Start Scanning</Text>
                                <Text style={s.scanBtnSub}>Event entry or session check-in</Text>
                            </View>
                            <ChevronRight size={20} color="rgba(255,255,255,0.6)" />
                        </Pressable>

                        <View style={{ height: 20 }} />
                    </>
                )}
            </ScrollView>
        </View>
    )
}

// ─── Loading skeleton ────────────────────────────────────────────────────────
function EventSkeleton() {
    return (
        <View style={{ gap: 16 }}>
            {/* Stats card skeleton */}
            <View style={sk.card}>
                <View style={[sk.band, { backgroundColor: "#FEC5B8" }]} />
                <View style={sk.body}>
                    <Skeleton width="40%" height={12} />
                    <View style={{ flexDirection: "row", gap: 8 }}>
                        <View style={sk.statBox}>
                            <Skeleton width={50} height={32} radius={6} />
                            <Skeleton width={60} height={10} />
                        </View>
                        <View style={sk.divider} />
                        <View style={sk.statBox}>
                            <Skeleton width={50} height={32} radius={6} />
                            <Skeleton width={60} height={10} />
                        </View>
                    </View>
                    <Skeleton width="100%" height={6} radius={3} />
                    <Skeleton width="45%" height={10} />
                </View>
            </View>

            {/* Assignment card skeleton */}
            <View style={sk.card}>
                <View style={[sk.band, { backgroundColor: "#C7CEE0" }]} />
                <View style={sk.body}>
                    <Skeleton width="35%" height={12} />
                    <View style={{ flexDirection: "row", gap: 6 }}>
                        <Skeleton width={80} height={26} radius={13} />
                        <Skeleton width={100} height={26} radius={13} />
                    </View>
                </View>
            </View>

            {/* Sessions section skeleton */}
            <Skeleton width={70} height={12} style={{ marginTop: 4 }} />
            {[1, 2].map(i => (
                <View key={i} style={sk.card}>
                    <View style={sk.body}>
                        <Skeleton width="60%" height={16} />
                        <View style={{ flexDirection: "row", gap: 6 }}>
                            <Skeleton width={70} height={20} radius={10} />
                            <Skeleton width={100} height={20} radius={10} />
                        </View>
                        <View style={sk.sep} />
                        <View style={{ flexDirection: "row" }}>
                            <View style={sk.statBox}><Skeleton width={30} height={20} /><Skeleton width={20} height={8} /></View>
                            <View style={sk.statBox}><Skeleton width={30} height={20} /><Skeleton width={40} height={8} /></View>
                            <View style={sk.statBox}><Skeleton width={30} height={20} /><Skeleton width={28} height={8} /></View>
                        </View>
                        <Skeleton width="100%" height={4} radius={2} />
                    </View>
                </View>
            ))}

            {/* Gates skeleton */}
            <Skeleton width={50} height={12} style={{ marginTop: 4 }} />
            <View style={{ flexDirection: "row", gap: 10 }}>
                {[1, 2].map(i => (
                    <View key={i} style={[sk.card, { flex: 1 }]}>
                        <View style={[sk.body, { gap: 8 }]}>
                            <Skeleton width={24} height={24} radius={6} />
                            <Skeleton width="70%" height={14} />
                            <Skeleton width="50%" height={10} />
                        </View>
                    </View>
                ))}
            </View>

            {/* Scan CTA skeleton */}
            <Skeleton width="100%" height={72} radius={16} style={{ marginTop: 4 }} />
        </View>
    )
}

const sk = StyleSheet.create({
    card: {
        backgroundColor: "#fff",
        borderRadius: 16,
        overflow: "hidden",
        shadowColor: "#000",
        shadowOpacity: 0.06,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
    },
    band: { height: 4 },
    body: { padding: 16, gap: 12 },
    statBox: { flex: 1, alignItems: "center" as const, gap: 6 },
    divider: { width: 1, height: 44, backgroundColor: "#F1F5F9" },
    sep: { height: 1, backgroundColor: "#F1F5F9" },
})

// ─── Mini stat ───────────────────────────────────────────────────────────────
function MiniStat({ label, value, color }: { label: string; value: number; color: string }) {
    return (
        <View style={s.miniStatCol}>
            <Text style={[s.miniStatVal, { color }]}>{value}</Text>
            <Text style={s.miniStatLabel}>{label}</Text>
        </View>
    )
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const SHADOW = Platform.select({
    ios: {
        shadowColor: "#000",
        shadowOpacity: 0.06,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
    },
    android: { elevation: 2 },
}) as object

const s = StyleSheet.create({
    scroll: {
        padding: 16,
        gap: 16,
    },

    // Card base
    card: {
        backgroundColor: "#fff",
        borderRadius: 16,
        overflow: "hidden",
        ...SHADOW,
    },
    cardBand: { height: 4 },
    cardBody: { padding: 16, gap: 12 },
    cardHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
    cardTitle: { fontSize: 14, fontWeight: "800", color: colors.navy, textTransform: "uppercase", letterSpacing: 0.4 },

    // Big number row
    bigRow: { flexDirection: "row", alignItems: "center" },
    bigCol: { flex: 1, alignItems: "center" },
    bigDivider: { width: 1, height: 44, backgroundColor: colors.borderSubtle },
    bigNum: { fontSize: 36, fontWeight: "900", color: colors.primary },
    bigLabel: { fontSize: 11, fontWeight: "600", color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.4, marginTop: 2 },

    // Progress
    progressTrack: { height: 6, backgroundColor: "#EEF2FF", borderRadius: 3, overflow: "hidden" },
    progressFill: { height: 6, backgroundColor: colors.primary, borderRadius: 3 },
    progressText: { fontSize: 12, color: colors.textMuted, marginTop: 4 },

    // My scope
    scopeBadge: {
        alignSelf: "flex-start",
        backgroundColor: "#EEF2FF",
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: radius.full,
    },
    scopeBadgeText: { fontSize: 13, fontWeight: "700", color: colors.navy },
    scopeLabel: { fontSize: 11, fontWeight: "600", color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.4 },
    chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    chip: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        backgroundColor: "#F1F5F9",
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: radius.full,
    },
    chipText: { fontSize: 12, fontWeight: "600", color: colors.navy },

    // Section
    sectionHead: {
        fontSize: 13,
        fontWeight: "800",
        color: colors.navy,
        textTransform: "uppercase",
        letterSpacing: 0.5,
        marginTop: 4,
    },

    // Session card
    sessionCard: {
        backgroundColor: "#fff",
        borderRadius: 14,
        padding: 14,
        gap: 10,
        ...SHADOW,
    },
    sessionTop: { flexDirection: "row", gap: 10 },
    sessionTitle: { fontSize: 15, fontWeight: "700", color: colors.navy },
    sessionMeta: { flexDirection: "row", flexWrap: "wrap", gap: 6, alignItems: "center" },
    sessionTag: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        backgroundColor: "#FFFBEB",
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: radius.full,
    },
    sessionTagText: { fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.3 },
    sessionMetaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
    sessionMetaText: { fontSize: 11, color: colors.textMuted },

    // Session stats
    sessionStatsWrap: { gap: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.borderSubtle },
    sessionStatsRow: { flexDirection: "row" },
    miniStatCol: { flex: 1, alignItems: "center" },
    miniStatVal: { fontSize: 18, fontWeight: "900" },
    miniStatLabel: { fontSize: 9, fontWeight: "600", color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.4 },
    miniProgressTrack: { height: 4, backgroundColor: "#EEF2FF", borderRadius: 2, overflow: "hidden" },
    miniProgressFill: { height: 4, backgroundColor: colors.success, borderRadius: 2 },

    // Gates grid
    gatesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
    gateCard: {
        width: "47%" as any,
        backgroundColor: "#fff",
        borderRadius: 12,
        padding: 12,
        gap: 4,
        borderWidth: 1,
        borderColor: colors.borderSubtle,
        ...SHADOW,
    },
    gateCardMine: { borderColor: colors.primary, borderWidth: 1.5 },
    gateName: { fontSize: 14, fontWeight: "700", color: colors.textMuted },
    gateDesc: { fontSize: 11, color: colors.textMuted },
    myBadge: {
        alignSelf: "flex-start",
        backgroundColor: "#FFF1EC",
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: radius.full,
        marginTop: 2,
    },
    myBadgeText: { fontSize: 10, fontWeight: "700", color: colors.primary },

    // Scan CTA
    scanBtn: {
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        backgroundColor: colors.primary,
        borderRadius: 16,
        padding: 16,
        marginTop: 4,
        ...Platform.select({
            ios: { shadowColor: colors.primary, shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
            android: { elevation: 6 },
        }),
    },
    scanBtnIcon: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: "rgba(255,255,255,0.2)",
        alignItems: "center",
        justifyContent: "center",
    },
    scanBtnTitle: { color: "#fff", fontSize: 17, fontWeight: "800" },
    scanBtnSub: { color: "rgba(255,255,255,0.7)", fontSize: 12, marginTop: 2 },
})
