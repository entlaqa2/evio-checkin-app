import { useQuery } from "@tanstack/react-query"
import {
    FlatList,
    Pressable,
    RefreshControl,
    StyleSheet,
    Text,
    View,
} from "react-native"
import { Stack, useRouter } from "expo-router"
import { LogOut, ChevronRight, Calendar } from "lucide-react-native"

import { EventsApi } from "@/api/events"
import { AuthApi } from "@/api/auth"
import { Card } from "@/components/ui/Card"
import { useAuthStore } from "@/auth/auth-store"
import { colors, radius, spacing } from "@/theme/colors"

export default function EventsListScreen() {
    const router = useRouter()
    const { user, refreshToken, clear } = useAuthStore()

    const query = useQuery({
        queryKey: ["events"],
        queryFn: async () => {
            const { events } = await EventsApi.list()
            return events
        },
    })

    async function logout() {
        try {
            if (refreshToken) await AuthApi.logout(refreshToken)
        } catch {
            // ignore
        }
        await clear()
        router.replace("/(auth)/login")
    }

    return (
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
            <Stack.Screen
                options={{
                    title: "Events",
                    headerRight: () => (
                        <Pressable onPress={logout} style={{ padding: 6 }}>
                            <LogOut size={20} color={colors.navy} />
                        </Pressable>
                    ),
                }}
            />

            <View style={styles.header}>
                <Text style={styles.greeting}>Hi, {user?.full_name ?? "there"}</Text>
                <Text style={styles.subgreeting}>Select an event to begin scanning.</Text>
            </View>

            <FlatList
                data={query.data ?? []}
                keyExtractor={(e) => e.id}
                contentContainerStyle={styles.list}
                refreshControl={
                    <RefreshControl
                        refreshing={query.isFetching && !query.isLoading}
                        onRefresh={() => query.refetch()}
                        tintColor={colors.primary}
                    />
                }
                ListEmptyComponent={
                    query.isLoading ? (
                        <Text style={styles.empty}>Loading…</Text>
                    ) : query.isError ? (
                        <Text style={styles.empty}>Couldn't load events.</Text>
                    ) : (
                        <Text style={styles.empty}>No events assigned to you yet.</Text>
                    )
                }
                renderItem={({ item }) => (
                    <Pressable onPress={() => router.push(`/(app)/events/${item.id}`)}>
                        <Card style={styles.eventCard}>
                            <View style={{ flex: 1, gap: 6 }}>
                                <Text style={styles.eventTitle}>{item.name}</Text>
                                {item.start_date ? (
                                    <View style={styles.metaRow}>
                                        <Calendar size={13} color={colors.textMuted} />
                                        <Text style={styles.meta}>
                                            {new Date(item.start_date).toLocaleDateString()}
                                        </Text>
                                    </View>
                                ) : null}
                            </View>
                            <ChevronRight size={20} color={colors.textMuted} />
                        </Card>
                    </Pressable>
                )}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    header: {
        paddingHorizontal: spacing.xl,
        paddingTop: spacing.lg,
        paddingBottom: spacing.md,
        gap: 4,
    },
    greeting: {
        fontSize: 20,
        fontWeight: "800",
        color: colors.navy,
    },
    subgreeting: {
        fontSize: 13,
        color: colors.textMuted,
    },
    list: {
        padding: spacing.xl,
        gap: spacing.md,
    },
    eventCard: {
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.md,
    },
    eventTitle: {
        fontSize: 16,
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
    empty: {
        fontSize: 14,
        color: colors.textMuted,
        textAlign: "center",
        padding: spacing.xxl,
    },
})
