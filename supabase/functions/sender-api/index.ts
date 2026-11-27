import { withSupabase } from "npm:@supabase/server@1.9.2";
import { parsePost } from "../_shared/validation.ts";

function json(data: unknown, status = 200): Response {
  return Response.json(data, { status });
}

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    const userId = ctx.userClaims?.id;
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

      const post = parsePost(body);
      if (!post) {
        return json({
          detail:
            "Invalid post. Provide content (max 4096 characters), an ISO 8601 UTC scheduled_at, and one or more supported channels.",
        }, 422);
      }

      const { data, error } = await ctx.supabase
        .from("posts")
        .insert({ ...post, user_id: userId })
        .select("id,status,scheduled_at,created_at")
        .single();

      if (error) {
        console.error("Post insert failed:", error.message);
        return json({ detail: "Could not create post." }, 503);
      }
      return json(data, 201);
    }

    if (req.method === "GET" && path.endsWith("/api/v1/posts")) {
      const { data, error } = await ctx.supabase
        .from("posts")
        .select("id,status,scheduled_at,created_at")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Post list failed:", error.message);
        return json({ detail: "Could not retrieve posts." }, 503);
      }
      return json(data ?? []);
    }

    return json({ detail: "Not found." }, 404);
  }),
};
