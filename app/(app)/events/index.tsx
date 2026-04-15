import { useQuery } from "@tanstack/react-query"
import {
    ActivityIndicator,
    FlatList,
    Platform,
    Pressable,
    RefreshControl,
    StyleSheet,
    Text,
    View,
} from "react-native"
import { Stack, useRouter } from "expo-router"
import {
    Calendar,
    ChevronRight,
    ScanLine,
    Settings,
    WifiOff,
} from "lucide-react-native"

import { EventsApi } from "@/api/events"
import { formatDate } from "@/lib/format"
// AuthApi removed — logout moved to settings
import { useAuthStore } from "@/auth/auth-store"
import { colors, radius, spacing } from "@/theme/colors"
import type { EventLite } from "@/types/api"

const SHADOW = Platform.select({
    ios: { shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
    android: { elevation: 2 },
}) as object

export default function EventsListScreen() {
    const router = useRouter()
    const { user } = useAuthStore()

    const query = useQuery({
        queryKey: ["events"],
        queryFn: async () => {
            const { events } = await EventsApi.list()
            return events
        },
    })

    function renderEvent({ item }: { item: EventLite }) {
        const statusColor =
            item.status === "active" ? colors.success
                : item.status === "draft" ? colors.warning
                    : colors.textMuted

        return (
            <Pressable
                onPress={() => router.push(`/(app)/events/${item.id}`)}
                style={({ pressed }) => [pressed && { opacity: 0.92, transform: [{ scale: 0.98 }] }]}
            >
                <View style={s.eventCard}>
                    {/* Gradient band */}
                    <View style={s.eventBand} />

                    <View style={s.eventBody}>
                        <View style={{ flex: 1, gap: 6 }}>
                            {/* Title */}
                            <Text style={s.eventName} numberOfLines={2}>{item.name}</Text>

                            {/* Meta row */}
                            <View style={s.eventMeta}>
                                {item.start_date && (
                                    <View style={s.metaChip}>
                                        <Calendar size={12} color={colors.navy} />
                                        <Text style={s.metaText}>
                                            {formatDate(item.start_date)}
                                        </Text>
                                    </View>
                                )}
                                {item.status && (
                                    <View style={[s.statusDot, { backgroundColor: statusColor }]} />
                                )}
                            </View>

                            {item.description && (
                                <Text style={s.eventDesc} numberOfLines={2}>{item.description}</Text>
                            )}
                        </View>

                        <ChevronRight size={20} color={colors.textMuted} />
                    </View>
                </View>
            </Pressable>
        )
    }

    return (
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
            <Stack.Screen
                options={{
                    title: "",
                    headerRight: () => (
                        <Pressable onPress={() => router.push("/(app)/settings")} style={s.settingsBtn} hitSlop={12}>
                            <Settings size={18} color={colors.navy} />
                        </Pressable>
                    ),
                    headerShadowVisible: false,
                }}
            />

            {/* Header */}
            <View style={s.header}>
                <View style={s.headerLeft}>
                    <View style={s.avatarCircle}>
                        <Text style={s.avatarText}>
                            {(user?.full_name ?? "?")[0].toUpperCase()}
                        </Text>
                    </View>
                    <View>
                        <Text style={s.greeting}>Hi, {user?.full_name?.split(" ")[0] ?? "there"}</Text>
                        <Text style={s.subgreeting}>Select an event to start scanning</Text>
                    </View>
                </View>
            </View>

            {/* Divider */}
            <View style={s.divider} />

            {/* Event list */}
            <FlatList
                data={query.data ?? []}
                keyExtractor={(e) => e.id}
                renderItem={renderEvent}
                contentContainerStyle={s.list}
                ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
                refreshControl={
                    <RefreshControl
                        refreshing={query.isFetching && !query.isLoading}
                        onRefresh={() => query.refetch()}
                        tintColor={colors.primary}
                    />
                }
                ListEmptyComponent={
                    <View style={s.emptyWrap}>
                        {query.isLoading ? (
                            <ActivityIndicator color={colors.primary} size="large" />
                        ) : query.isError ? (
                            <>
                                <WifiOff size={40} color={colors.textMuted} />
                                <Text style={s.emptyTitle}>Connection error</Text>
                                <Text style={s.emptyBody}>Pull down to retry</Text>
                            </>
                        ) : (
                            <>
                                <ScanLine size={40} color={colors.textMuted} />
                                <Text style={s.emptyTitle}>No events yet</Text>
                                <Text style={s.emptyBody}>
                                    Your admin hasn't assigned you to any events.
                                </Text>
                            </>
                        )}
                    </View>
                }
            />
        </View>
    )
}

const s = StyleSheet.create({
    // Header
    header: {
        paddingHorizontal: 20,
        paddingTop: 4,
        paddingBottom: 16,
        backgroundColor: colors.surface,
    },
    headerLeft: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    avatarCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.navy,
        alignItems: "center",
        justifyContent: "center",
    },
    avatarText: { color: "#fff", fontSize: 18, fontWeight: "800" },
    greeting: { fontSize: 18, fontWeight: "800", color: colors.navy },
    subgreeting: { fontSize: 13, color: colors.textMuted, marginTop: 1 },
    settingsBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: "#F1F5F9",
        alignItems: "center",
        justifyContent: "center",
    },
    divider: { height: 1, backgroundColor: colors.borderSubtle },

    // List
    list: { padding: 16, paddingBottom: 40 },

    // Event card
    eventCard: {
        backgroundColor: "#fff",
        borderRadius: 16,
        overflow: "hidden",
        ...SHADOW,
    },
    eventBand: {
        height: 4,
        backgroundColor: colors.navy,
    },
    eventBody: {
        flexDirection: "row",
        alignItems: "center",
        padding: 16,
        gap: 12,
    },
    eventName: {
        fontSize: 16,
        fontWeight: "700",
        color: colors.navy,
        lineHeight: 22,
    },
    eventMeta: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    metaChip: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        backgroundColor: "#F1F5F9",
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: radius.full,
    },
    metaText: {
        fontSize: 11,
        fontWeight: "600",
        color: colors.navy,
    },
    statusDot: {
        width: 7,
        height: 7,
        borderRadius: 4,
    },
    eventDesc: {
        fontSize: 12,
        color: colors.textMuted,
        lineHeight: 17,
    },

    // Empty
    emptyWrap: {
        alignItems: "center",
        paddingTop: 80,
        gap: 10,
    },
    emptyTitle: {
        fontSize: 17,
        fontWeight: "700",
        color: colors.navy,
        marginTop: 8,
    },
    emptyBody: {
        fontSize: 13,
        color: colors.textMuted,
        textAlign: "center",
        paddingHorizontal: 40,
    },
})
