import { create } from "zustand"
import { SecureStorage } from "./secure-storage"
import type { AuthTokens, SecurityUserPublic } from "@/types/api"

interface AuthState {
    user: SecurityUserPublic | null
    accessToken: string | null
    refreshToken: string | null
    hydrated: boolean

    hydrate: () => Promise<void>
    setSession: (user: SecurityUserPublic, tokens: AuthTokens) => Promise<void>
    updateTokens: (tokens: AuthTokens) => Promise<void>
    clear: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    accessToken: null,
    refreshToken: null,
    hydrated: false,

    async hydrate() {
        const [accessToken, refreshToken, userJson] = await Promise.all([
            SecureStorage.getAccessToken(),
            SecureStorage.getRefreshToken(),
            SecureStorage.getUser(),
        ])
        const user = userJson ? (JSON.parse(userJson) as SecurityUserPublic) : null
        set({ accessToken, refreshToken, user, hydrated: true })
    },

    async setSession(user, tokens) {
        await Promise.all([
            SecureStorage.setAccessToken(tokens.accessToken),
            SecureStorage.setRefreshToken(tokens.refreshToken),
            SecureStorage.setUser(JSON.stringify(user)),
        ])
        set({
            user,
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
        })
    },

    async updateTokens(tokens) {
        await Promise.all([
            SecureStorage.setAccessToken(tokens.accessToken),
            SecureStorage.setRefreshToken(tokens.refreshToken),
        ])
        set({
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
        })
    },

    async clear() {
        // Only clear session tokens — keep biometric credentials so
        // the user can re-login with biometric after logout.
        await SecureStorage.clearSession()
        set({ user: null, accessToken: null, refreshToken: null })
    },
}))
