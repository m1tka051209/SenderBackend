# Sender API

Authenticated backend for the Sender post planner. It runs as a Supabase Edge Function; no separate hosting provider is required.

## Deployment

- Supabase project: `https://itegkvnsfeuvbgjlpruj.supabase.co`
- Function: `sender-api`
- API base URL: `https://itegkvnsfeuvbgjlpruj.supabase.co/functions/v1/sender-api/api/v1`

## Authentication

All endpoints require a signed-in Supabase Auth user. Send the user's access token as `Authorization: Bearer <access-token>` and the project's publishable key in `apikey`. In a Supabase client, prefer `supabase.functions.invoke` so the SDK supplies the session token.

The function uses pinned `@supabase/server@1.9.2`, validates the user JWT, and queries through `ctx.supabase`, which is scoped by Row Level Security. The user's normalized ID is read from `ctx.userClaims.id`. No service-role key is used for user requests.

## Endpoints

- `GET /health` — authenticated API health check.
- `POST /posts` — create a scheduled post.
- `GET /posts` — list the signed-in user's posts, newest first.

Example create body:

```json
{
  "content": "Hello from Sender",
  "scheduled_at": "2026-12-01T10:00:00Z",
  "channels": ["telegram", "vk"]
}
```

Accepted channels: `telegram`, `vk`, `dzen`. Content is limited to 4096 characters. Scheduled times must be UTC ISO 8601 values ending in `Z` or `+00:00`.

## Database and access control

The `public.posts` table has RLS enabled. Authenticated users can only read their own posts and insert rows whose `user_id` equals their authenticated user ID. Anonymous access is revoked. The `user_id` column is required and references `auth.users(id)`.

For a fresh project, apply `sql/create_posts.sql`. Existing projects must apply migrations in order.

## Free-tier keep-alive

GitHub Actions calls the harmless `sender_keepalive` RPC every six hours using only the publishable key. This may reduce the risk of inactivity pausing, but Supabase does not guarantee that any keep-alive request will prevent a Free project from pausing. Free-plan quotas and inactivity rules still apply.

## CI checks

GitHub Actions runs Deno formatting, lint, validation tests, and type checking on pushes and pull requests.

## Important scope

This API currently stores scheduled posts and returns them to the authenticated user. It does **not** yet publish to Telegram, VK, or Dzen. Actual publishing requires platform-specific OAuth/app credentials and a scheduler/worker; no posts are marked as sent until those integrations exist.

## Local development

Use Supabase CLI and the Edge Function source at `supabase/functions/sender-api/index.ts`. Never commit access tokens, local `.env` files, or secret API keys.
