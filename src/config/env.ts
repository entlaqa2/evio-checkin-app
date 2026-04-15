import Constants from "expo-constants"

/**
 * API base URL — read from EXPO_PUBLIC_API_BASE_URL env (set per EAS profile)
 * or the static extra in app.json as fallback.
 */
export const API_BASE_URL =
    process.env.EXPO_PUBLIC_API_BASE_URL ??
    (Constants.expoConfig?.extra as { apiBaseUrl?: string } | undefined)?.apiBaseUrl ??
    "http://192.168.110.214:5000"
