import { Stack } from "expo-router"
import { Platform } from "react-native"
import { colors } from "@/theme/colors"

export default function AppLayout() {
    return (
        <Stack
            screenOptions={{
                headerTintColor: colors.navy,
                headerTitleStyle: { fontWeight: "800", fontSize: 17, color: colors.navy },
                headerStyle: {
                    backgroundColor: colors.surface,
                    ...Platform.select({
                        ios: { shadowColor: "transparent" },   // we'll use border instead
                        android: { elevation: 0 },
                    }),
                },
                headerShadowVisible: false,
                contentStyle: { backgroundColor: colors.bg },
                animation: "slide_from_right",
            }}
        />
    )
}
