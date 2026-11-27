# Sender API

Authenticated backend for the Sender post planner. It runs as a Supabase Edge Function; no separate hosting provider is required.

## Deployment

- Supabase project: `https://itegkvnsfeuvbgjlpruj.supabase.co`
- Function: `sender-api`
- API base URL: `https://itegkvnsfeuvbgjlpruj.supabase.co/functions/v1/sender-api/api/v1`

## Authentication and account lifecycle

All business endpoints require a signed-in Supabase Auth user. The mobile/web client uses the Supabase Auth SDK:
- Register: `supabase.auth.signUp({ email, password })`
- Sign in: `supabase.auth.signInWithPassword({ email, password })`
- Sign out: `supabase.auth.signOut()`
- Password recovery: `supabase.auth.resetPasswordForEmail(email)`

Email confirmation and password rules are configured in Supabase Auth settings. Send the session access token as `Authorization: Bearer <access-token>` and the publishable key in `apikey`. Prefer `supabase.functions.invoke`, which supplies the session token.

The function uses pinned `@supabase/server@1.9.2`, validates the user JWT, and queries through `ctx.supabase`, which is scoped by Row Level Security. The user's ID is read from `ctx.userClaims.id`. No service-role key is used for user requests.

## Endpoints

- `GET /health` — authenticated API health check.
- `POST /posts` — create a scheduled post.
- `GET /posts` — list the signed-in user's posts, ordered by scheduled time.
- `PATCH /posts/{id}` — replace the content, schedule and channels of a pending post.
- `DELETE /posts/{id}` — delete a pending post.

Create/update body:

```json
{
  "content": "Hello from Sender",
  "scheduled_at": "2026-12-01T10:00:00Z",
  "channels": ["telegram", "vk"]
}
```

Accepted channels: `telegram`, `vk`, `dzen`. Content must be non-empty and no longer than 4096 characters. Scheduled times must be UTC ISO 8601 values ending in `Z` or `+00:00`. Duplicate channels are rejected. Only pending posts can be edited or deleted.

## Database and access control

The `public.posts` table has RLS enabled. Authenticated users can only read their own posts and insert rows whose `user_id` equals their authenticated user ID. Update/delete policies are also scoped to the owner and pending status. Anonymous access is revoked. The `user_id` column is required and references `auth.users(id)`.

For a fresh project, apply migrations in `supabase/migrations` in timestamp order. Do not apply the legacy one-shot SQL after migrations.

## Free-tier keep-alive

GitHub Actions calls the harmless `sender_keepalive` RPC every six hours using only the publishable key. This may reduce the risk of inactivity pausing, but Supabase does not guarantee that any keep-alive request will prevent a Free project from pausing. Free-plan quotas and inactivity rules still apply.

## CI checks

GitHub Actions runs Deno formatting, lint, validation tests, and type checking on pushes and pull requests.

## Publishing scope

This backend stores and manages scheduled posts. It does not yet publish to Telegram, VK, or Dzen and does not run a delivery scheduler. Actual publishing requires platform credentials and a worker/scheduler. Dzen publishing availability and API access must be confirmed before implementing that adapter. Posts are not marked as sent until delivery integrations exist.

## Local development

Use Supabase CLI and the Edge Function source at `supabase/functions/sender-api/index.ts`. Never commit access tokens, local `.env` files, or secret API keys.
