import { http } from "./client"
import type { LoginResponse, SecurityUserPublic } from "@/types/api"

export const AuthApi = {
    async login(username: string, password: string): Promise<LoginResponse> {
        const res = await http.post("/api/mobile/v1/auth/login", { username, password })
        return res.data
    },
    async logout(refreshToken: string): Promise<void> {
        await http.post("/api/mobile/v1/auth/logout", { refreshToken })
    },
    async me(): Promise<{ user: SecurityUserPublic }> {
        const res = await http.get("/api/mobile/v1/auth/me")
        return res.data
    },
    async changePassword(currentPassword: string, newPassword: string): Promise<void> {
        await http.post("/api/mobile/v1/auth/change-password", {
            currentPassword,
            newPassword,
        })
    },
}
