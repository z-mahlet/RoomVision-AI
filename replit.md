# RoomVision

RoomVision helps people preview AI-generated interior redesigns using photos of their own rooms.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/roomvision run dev` — run the Expo mobile app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — workspace database connection
- Required secret: `GEMINI_API_KEY` — server-side Gemini image generation

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Mobile: Expo SDK 58, Expo Router, React Native
- API: Express 5, Google GenAI SDK
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/roomvision/app/` — home, design setup, result comparison, and local history screens
- `artifacts/roomvision/contexts/DesignLibraryContext.tsx` — on-device saved design library
- `artifacts/roomvision/lib/designFiles.ts` — local photo storage
- `artifacts/api-server/src/routes/roomvision.ts` — Gemini image generation and input limits
- `lib/api-spec/openapi.yaml` — API contract; regenerate clients and Zod schemas with the codegen command above

## Architecture decisions

- The Gemini credential stays on the API server; the mobile app sends the photo to the server over HTTPS.
- User designs and room images remain on-device; the API does not store photos or design history.
- API-generated clients and request validation both come from the OpenAPI contract.

## Product

- Android-first room redesign app with gallery and camera photo selection.
- Supports room categories, full redesign or improvement, eight visual styles, design notes, and optional budgets.
- Shows the original and redesigned room side by side; users can save, share, and revisit designs on the same device.

## User preferences

- Keep the initial version focused on a simple, welcoming room-redesign flow.

## Gotchas

- Image-generation requests are limited to six per client in a ten-minute window; the in-memory limit resets when the API server restarts.
- Room photos are sent as base64 JSON, so keep the API parser limit and OpenAPI request limit aligned.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
