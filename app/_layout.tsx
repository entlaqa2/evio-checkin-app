import { useEffect } from "react"
import { Slot, Stack, useRouter, useSegments } from "expo-router"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { GestureHandlerRootView } from "react-native-gesture-handler"
import { SafeAreaProvider } from "react-native-safe-area-context"
import { StatusBar } from "expo-status-bar"
import { View, ActivityIndicator } from "react-native"

import { useAuthStore } from "@/auth/auth-store"
import { colors } from "@/theme/colors"

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            retry: 1,
            staleTime: 15_000,
            refetchOnWindowFocus: false,
        },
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
        if (!accessToken && !inAuth) {
            router.replace("/(auth)/login")
        } else if (accessToken && inAuth) {
            router.replace("/(app)/events")
        }
    }, [hydrated, accessToken, segments, router])

    if (!hydrated) {
        return (
            <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg }}>
                <ActivityIndicator color={colors.primary} />
            </View>
        )
    }
    return <Slot />
}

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
