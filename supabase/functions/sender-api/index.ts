import { withSupabase } from "npm:@supabase/server@1.9.2";
import { parsePost } from "../_shared/validation.ts";

function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function postIdFromPath(path: string): string | null {
  const match = path.match(/\/api\/v1\/posts\/([^/]+)$/);
  if (!match) return null;
  const id = match[1];
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
    ? id
    : null;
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
          detail: "Invalid post. Provide non-empty content (max 4096 characters), an ISO 8601 UTC scheduled_at, and one or more supported channels.",
        }, 422);
      }

      const { data, error } = await ctx.supabase
        .from("posts")
        .insert({ ...post, user_id: userId })
        .select("id,status,scheduled_at,created_at,content,channels")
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
        .select("id,status,scheduled_at,created_at,content,channels")
        .order("scheduled_at", { ascending: true });

      if (error) {
        console.error("Post list failed:", error.message);
        return json({ detail: "Could not retrieve posts." }, 503);
      }
      return json(data ?? []);
    }

    if (req.method === "PATCH" && path.includes("/api/v1/posts/")) {
      const id = postIdFromPath(path);
      if (!id) return json({ detail: "Invalid post ID." }, 400);

      let body: unknown;
      try {
        body = await req.json();
      } catch {
        return json({ detail: "Request body must be valid JSON." }, 400);
      }

      const post = parsePost(body);
      if (!post) {
        return json({ detail: "Invalid post. A complete valid post body is required." }, 422);
      }

      const { data, error } = await ctx.supabase
        .from("posts")
        .update(post)
        .eq("id", id)
        .eq("status", "pending")
        .select("id,status,scheduled_at,created_at,content,channels")
        .maybeSingle();

      if (error) {
        console.error("Post update failed:", error.message);
        return json({ detail: "Could not update post." }, 503);
      }
      if (!data) return json({ detail: "Pending post not found." }, 404);
      return json(data);
    }

    if (req.method === "DELETE" && path.includes("/api/v1/posts/")) {
      const id = postIdFromPath(path);
      if (!id) return json({ detail: "Invalid post ID." }, 400);

      const { data, error } = await ctx.supabase
        .from("posts")
        .delete()
        .eq("id", id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();

      if (error) {
        console.error("Post delete failed:", error.message);
        return json({ detail: "Could not delete post." }, 503);
      }
      if (!data) return json({ detail: "Pending post not found." }, 404);
      return json({ deleted: true, id: data.id });
    }

    return json({ detail: "Not found." }, 404);
  }),
};
