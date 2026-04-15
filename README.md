# Evio Check-in

React Native (Expo) mobile app used by event security staff to scan attendee QR
codes at gates and sessions. Replaces the old web-based gate portal in the main
`evio` web app.

## Stack

- **Expo SDK 51** + Expo Router (file-based routing)
- **TypeScript** (strict)
- **TanStack Query** for server state
- **Zustand** for auth/UI state
- **expo-camera** for QR scanning
- **expo-secure-store** for JWT persistence
- **expo-local-authentication** for Face ID / Touch ID

## Setup

```bash
yarn install
yarn start            # Expo dev server
yarn ios              # Run on iOS simulator
yarn android          # Run on Android emulator
```

The app talks to the main `evio` web app via `/api/mobile/v1/*` routes.
Configure the backend URL via the `EXPO_PUBLIC_API_BASE_URL` env var (see
`eas.json` profiles). During dev it defaults to `http://localhost:5000`.

## Auth

Security staff accounts are created in the web admin UI
(`/admin/event-management/:id/security` → Staff tab). The admin gets a one-time
password that's shared with the staff member. On first login, the app prompts
for biometric enrollment.

## Scan flow

1. **Login** (username + password → optional biometric)
2. **Events list** — shows only events the user has `security_assignments` for
3. **Event home** — live stats + session list + mode selector
4. **Scanner** — camera-based QR scan
5. **Result overlay** — admit / deny / duplicate feedback

QR codes are signed with each organization's `qr_signing_secret`. The server
verifies the signature before any DB lookup, making forged QRs impossible.

## Builds

EAS Build with internal distribution only:

```bash
eas build --profile preview --platform ios
eas build --profile preview --platform android
```
