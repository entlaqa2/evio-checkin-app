import { Stack } from "expo-router"
import { colors } from "@/theme/colors"

export default function AppLayout() {
    return (
        <Stack
            screenOptions={{
                headerTintColor: colors.navy,
                headerTitleStyle: { fontWeight: "700" },
                headerStyle: { backgroundColor: colors.surface },
                contentStyle: { backgroundColor: colors.bg },
            }}
        />
    )
}
