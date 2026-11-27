# Sender API

Backend for Sender, hosted as a Supabase Edge Function. No separate hosting service is required.

## Deployment

- Supabase project: `https://itegkvnsfeuvbgjlpruj.supabase.co`
- Function: `sender-api`
- API base URL: `https://itegkvnsfeuvbgjlpruj.supabase.co/functions/v1/sender-api/api/v1`

## Authentication and keys

Every endpoint requires a valid Supabase Auth user session. The function uses `@supabase/server` with `auth: "user"` to validate the access token. The gateway JWT check is disabled in `supabase/config.toml` because modern publishable and secret API keys are not JWTs; authentication is enforced inside the function.

The function uses the server-side Supabase secret key through `ctx.supabaseAdmin`. It never belongs in the mobile app or public source. The app should use only the publishable key and the signed-in user's access token.

## Endpoints

- `GET /health`
- `POST /posts`
- `GET /posts`

Post creation accepts `content` (up to 4096 characters), UTC `scheduled_at`, and one or more channels from `telegram`, `vk`, `dzen`. Responses expose only post metadata.

## Database

The `posts` table has RLS enabled and no client policies. Only the Edge Function's server-side client accesses it. Posts created by this API are associated with `auth.users.id`; list requests are filtered to the authenticated user.

For a fresh project, apply `sql/create_posts.sql`. The current Sender project already has the schema and the `user_id` migration applied.

## Free-tier keep-alive

GitHub Actions calls the harmless `sender_keepalive` RPC every six hours. The workflow uses the public publishable key only. This creates database activity and can reduce inactivity-pause risk, but it cannot guarantee that Supabase will never pause a Free project. Usage remains subject to Supabase Free quotas.

## Local development

The Edge Function source is in `supabase/functions/sender-api/index.ts`. Copy `.env.example` to `supabase/functions/.env` for local development. Do not commit access tokens, `.env` files, or secret API keys.
