import { withSupabase } from "npm:@supabase/server@^1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

const authenticatedHandler = withSupabase(
  { auth: "user" },
  async (req, ctx) => {
    const userId = ctx.userClaims?.sub;
    if (typeof userId !== "string") {
      return json({ detail: "Authentication required." }, 401);
    }

    const path = new URL(req.url).pathname;

    if (req.method === "GET" && path.endsWith("/api/v1/health")) {
      return json({ status: "ok" });
    }

    if (req.method === "POST" && path.endsWith("/api/v1/posts")) {
      let body: unknown;
      try {
        body = await req.json();
      } catch {
        return json({ detail: "Request body must be valid JSON." }, 400);
      }

      if (!body || typeof body !== "object" || Array.isArray(body)) {
        return json({ detail: "Invalid post payload." }, 422);
      }

      const post = body as Record<string, unknown>;
      const channels = post.channels;
      const allowedChannels = new Set(["telegram", "vk", "dzen"]);
      const scheduledAt = post.scheduled_at;

      if (typeof post.content !== "string" || post.content.length > 4096) {
        return json({ detail: "content must be a string of at most 4096 characters." }, 422);
      }
      if (
        typeof scheduledAt !== "string" ||
        !(scheduledAt.endsWith("Z") || scheduledAt.endsWith("+00:00")) ||
        !Number.isFinite(Date.parse(scheduledAt))
      ) {
        return json({ detail: "scheduled_at must be an ISO 8601 UTC date-time." }, 422);
      }
      if (
        !Array.isArray(channels) ||
        channels.length < 1 ||
        !channels.every((channel) => typeof channel === "string" && allowedChannels.has(channel))
      ) {
        return json({ detail: "channels must contain telegram, vk, or dzen." }, 422);
      }

      const { data, error } = await ctx.supabaseAdmin
        .from("posts")
        .insert({
          content: post.content,
          scheduled_at: scheduledAt,
          channels,
          user_id: userId,
        })
        .select("id,status,scheduled_at,created_at")
        .single();

      if (error) {
        console.error("Post insert failed:", error.message);
        return json({ detail: "Could not create post." }, 503);
      }
      return json(data, 201);
    }

    if (req.method === "GET" && path.endsWith("/api/v1/posts")) {
      const { data, error } = await ctx.supabaseAdmin
        .from("posts")
        .select("id,status,scheduled_at,created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Post list failed:", error.message);
        return json({ detail: "Could not retrieve posts." }, 503);
      }
      return json(data ?? []);
    }

    return json({ detail: "Not found." }, 404);
  },
);

export default {
  async fetch(req: Request): Promise<Response> {
    if (req.method === "OPTIONS") {
      return new Response("ok", { headers: corsHeaders });
    }
    const response = await authenticatedHandler(req);
    const headers = new Headers(response.headers);
    for (const [key, value] of Object.entries(corsHeaders)) {
      headers.set(key, value);
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
