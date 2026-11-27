import { parsePost } from "./validation.ts";

Deno.test("accepts a valid scheduled post", () => {
  const post = parsePost({
    content: "Hello Sender",
    scheduled_at: "2026-12-01T10:00:00Z",
    channels: ["telegram", "vk"],
  });
  if (!post) throw new Error("Expected valid post to pass validation");
  if (post.channels.length !== 2) throw new Error("Expected both channels");
});

Deno.test("rejects content longer than 4096 characters", () => {
  const post = parsePost({
    content: "x".repeat(4097),
    scheduled_at: "2026-12-01T10:00:00Z",
    channels: ["telegram"],
  });
  if (post !== null) throw new Error("Expected oversized content to fail");
});

Deno.test("rejects non-UTC scheduled times", () => {
  const post = parsePost({
    content: "Hello",
    scheduled_at: "2026-12-01T10:00:00+03:00",
    channels: ["telegram"],
  });
  if (post !== null) throw new Error("Expected non-UTC time to fail");
});

Deno.test("rejects unsupported channels", () => {
  const post = parsePost({
    content: "Hello",
    scheduled_at: "2026-12-01T10:00:00Z",
    channels: ["telegram", "unsupported"],
  });
  if (post !== null) throw new Error("Expected unsupported channel to fail");
});

Deno.test("rejects an empty channel list", () => {
  const post = parsePost({
    content: "Hello",
    scheduled_at: "2026-12-01T10:00:00Z",
    channels: [],
  });
  if (post !== null) throw new Error("Expected empty channels to fail");
});

Deno.test("rejects malformed JSON shapes", () => {
  if (parsePost(null) !== null) throw new Error("Expected null to fail");
  if (parsePost([]) !== null) throw new Error("Expected array to fail");
  if (parsePost("text") !== null) throw new Error("Expected string to fail");
});
