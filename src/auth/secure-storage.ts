import * as SecureStore from "expo-secure-store"

const KEYS = {
    accessToken: "evio.access_token",
    refreshToken: "evio.refresh_token",
    user: "evio.user",
    biometricEnabled: "evio.biometric_enabled",
    /** Encrypted credentials for biometric re-login */
    bioCredentials: "evio.bio_credentials",
} as const

export const SecureStorage = {
    // ── Session tokens ───────────────────────────────────────────────────────
    async setAccessToken(token: string) {
        await SecureStore.setItemAsync(KEYS.accessToken, token)
    },
    async getAccessToken(): Promise<string | null> {
        return SecureStore.getItemAsync(KEYS.accessToken)
    },
    async setRefreshToken(token: string) {
        await SecureStore.setItemAsync(KEYS.refreshToken, token)
    },
    async getRefreshToken(): Promise<string | null> {
        return SecureStore.getItemAsync(KEYS.refreshToken)
    },
    async setUser(userJson: string) {
        await SecureStore.setItemAsync(KEYS.user, userJson)
    },
    async getUser(): Promise<string | null> {
        return SecureStore.getItemAsync(KEYS.user)
    },

    // ── Biometric ────────────────────────────────────────────────────────────
    async setBiometricEnabled(v: boolean) {
        await SecureStore.setItemAsync(KEYS.biometricEnabled, v ? "1" : "0")
        if (!v) {
            // Clear stored credentials when biometric is disabled
            await SecureStore.deleteItemAsync(KEYS.bioCredentials)
        }
    },
    async isBiometricEnabled(): Promise<boolean> {
        return (await SecureStore.getItemAsync(KEYS.biometricEnabled)) === "1"
    },

    /**
     * Store login credentials in the OS keychain (encrypted at rest).
     * Called after a successful password login when biometric is enabled.
     */
    async saveBioCredentials(username: string, password: string) {
        const payload = JSON.stringify({ username, password })
        await SecureStore.setItemAsync(KEYS.bioCredentials, payload)
    },
    /**
     * Retrieve stored credentials for biometric re-login.
     * Returns null if nothing stored (e.g. never logged in, or biometric disabled).
     */
    async getBioCredentials(): Promise<{ username: string; password: string } | null> {
        const raw = await SecureStore.getItemAsync(KEYS.bioCredentials)
        if (!raw) return null
        try {
            return JSON.parse(raw)
        } catch {
            return null
        }
    },
    async hasBioCredentials(): Promise<boolean> {
        const raw = await SecureStore.getItemAsync(KEYS.bioCredentials)
        return !!raw
    },

    // ── Logout ───────────────────────────────────────────────────────────────
    /**
     * Clear session tokens but KEEP biometric credentials + preference.
     * Biometric re-login needs the stored creds to survive logout.
     */
    async clearSession() {
        await Promise.all([
            SecureStore.deleteItemAsync(KEYS.accessToken),
            SecureStore.deleteItemAsync(KEYS.refreshToken),
            SecureStore.deleteItemAsync(KEYS.user),
        ])
    },
    /**
     * Full wipe — session + biometric creds + preference.
     * Used when disabling biometric or deactivating account.
     */
    async clearAll() {
        await Promise.all([
            SecureStore.deleteItemAsync(KEYS.accessToken),
            SecureStore.deleteItemAsync(KEYS.refreshToken),
            SecureStore.deleteItemAsync(KEYS.user),
            SecureStore.deleteItemAsync(KEYS.biometricEnabled),
            SecureStore.deleteItemAsync(KEYS.bioCredentials),
        ])
    },
}
