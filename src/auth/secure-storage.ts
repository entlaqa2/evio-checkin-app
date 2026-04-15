import * as SecureStore from "expo-secure-store"

const KEYS = {
    accessToken: "evio.access_token",
    refreshToken: "evio.refresh_token",
    user: "evio.user",
    biometricEnabled: "evio.biometric_enabled",
} as const

export const SecureStorage = {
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
    async setBiometricEnabled(v: boolean) {
        await SecureStore.setItemAsync(KEYS.biometricEnabled, v ? "1" : "0")
    },
    async isBiometricEnabled(): Promise<boolean> {
        return (await SecureStore.getItemAsync(KEYS.biometricEnabled)) === "1"
    },
    async clear() {
        await Promise.all([
            SecureStore.deleteItemAsync(KEYS.accessToken),
            SecureStore.deleteItemAsync(KEYS.refreshToken),
            SecureStore.deleteItemAsync(KEYS.user),
        ])
    },
}
