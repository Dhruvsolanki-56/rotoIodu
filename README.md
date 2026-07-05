# Rototech Mobile

React Native (Expo) app for the Rototech Sales Dashboard. It talks to the
**existing** FastAPI backend — no backend logic, workflows, or schema were changed.

## How it connects

- Auth uses the backend's documented **Bearer-token** path (login returns
  `access_token`; every request sends `Authorization: Bearer <token>`). The token
  is stored in the device Keychain/Keystore via `expo-secure-store`.
- API base URL lives in [src/config.ts](src/config.ts). It defaults to
  `http://192.168.29.70:8000` (the PC's LAN IP where the backend binds).

### Pointing at your machine

The phone and the PC running the backend must be on the **same Wi-Fi**.
If your LAN IP differs, set it once when starting:

```bash
# Windows PowerShell
$env:EXPO_PUBLIC_API_BASE_URL = "http://<YOUR-PC-LAN-IP>:8000"; npx expo start
```

For an Android emulator use `http://10.0.2.2:8000`.

## Run

```bash
cd mobile
npm install          # already done
npx expo start       # then scan the QR with the Expo Go app
```

## Structure

```
app/                      expo-router screens
  _layout.tsx             root: AuthProvider + auth-gated routing
  login.tsx               password + OTP login, forgot-password flow
  (tabs)/                 bottom-tab shell
    index.tsx             Dashboard (stats, pipeline donut, recent deals)
    deals.tsx             Deals list (search, status filter, infinite scroll)
    customers.tsx         Customers list
    projects.tsx          Projects list
    more.tsx              Hub: Finance / Tasks / Settings + logout
  deal/[id].tsx           Deal detail + status actions
  customer/[id].tsx       Customer detail (deals + projects)
  project/[id].tsx        Project detail
  finance.tsx             Finance summary + invoices
  tasks.tsx               Tasks list + complete action
  settings.tsx            Profile + change password
src/
  api/                    client (Bearer auth), services, secure storage
  auth/                   AuthContext (login/logout/permissions)
  components/             ui primitives, charts (SVG), search/filter, headers
  theme/                  monochrome design tokens
  lib/                    formatting helpers
  types/                  backend response types
```

## Design

Monochrome stone/neutral palette mirroring the web dashboard — white cards on a
`#fafaf9` canvas, soft shadows, `rounded-2xl` surfaces, bold tracked labels.
Charts use a restrained set of light accent tones so color reads as gentle
emphasis on the otherwise mono surface.
