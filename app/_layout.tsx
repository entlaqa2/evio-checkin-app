import { useEffect } from "react"
import { Slot, useRouter, useSegments } from "expo-router"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { GestureHandlerRootView } from "react-native-gesture-handler"
import { SafeAreaProvider } from "react-native-safe-area-context"
import { StatusBar } from "expo-status-bar"
import { ActivityIndicator, StyleSheet, Text, View } from "react-native"
import { ScanLine } from "lucide-react-native"

import { useAuthStore } from "@/auth/auth-store"
import { colors } from "@/theme/colors"

const queryClient = new QueryClient({
    defaultOptions: {
        queries: { retry: 1, staleTime: 15_000, refetchOnWindowFocus: false },
    },
})

function AuthGate() {
    const router = useRouter()
    const segments = useSegments()
    const { hydrated, hydrate, accessToken } = useAuthStore()

    useEffect(() => {
        if (!hydrated) hydrate()
    }, [hydrated, hydrate])

    useEffect(() => {
        if (!hydrated) return
        const inAuth = segments[0] === "(auth)"
        if (!accessToken && !inAuth) router.replace("/(auth)/login")
        else if (accessToken && inAuth) router.replace("/(app)/events")
    }, [hydrated, accessToken, segments, router])

    if (!hydrated) {
        return (
            <View style={splash.wrap}>
                <View style={splash.badge}>
                    <ScanLine size={28} color="#fff" />
                </View>
                <Text style={splash.title}>Evio Check-in</Text>
                <ActivityIndicator color={colors.primary} style={{ marginTop: 24 }} />
            </View>
        )
    }
    return <Slot />
}

const splash = StyleSheet.create({
    wrap: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.bg,
    },
    badge: {
        width: 64,
        height: 64,
        borderRadius: 18,
        backgroundColor: colors.primary,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 16,
        shadowColor: colors.primary,
        shadowOpacity: 0.3,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 6 },
        elevation: 8,
    },
    title: {
        fontSize: 18,
        fontWeight: "800",
        color: colors.navy,
        letterSpacing: -0.3,
    },
})

export default function RootLayout() {
    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <SafeAreaProvider>
                <QueryClientProvider client={queryClient}>
                    <StatusBar style="dark" />
                    <AuthGate />
                </QueryClientProvider>
            </SafeAreaProvider>
        </GestureHandlerRootView>
    )
}
