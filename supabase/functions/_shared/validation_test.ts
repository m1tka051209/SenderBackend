import { parsePost } from "./validation.ts";

const validPost = {
  content: "Hello Sender",
  scheduled_at: "2026-12-01T10:00:00Z",
  channels: ["telegram", "vk"],
};

Deno.test("accepts a valid scheduled post", () => {
  const post = parsePost(validPost);
  if (!post) throw new Error("Expected valid post to pass validation");
  if (post.channels.length !== 2) throw new Error("Expected both channels");
});

Deno.test("rejects content longer than 4096 characters", () => {
  if (parsePost({ ...validPost, content: "x".repeat(4097) }) !== null) {
    throw new Error("Expected oversized content to fail");
  }
});

Deno.test("rejects empty or whitespace-only content", () => {
  for (const content of ["", "   ", "\n\t"]) {
    if (parsePost({ ...validPost, content }) !== null) {
      throw new Error("Expected empty content to fail");
    }
  }
});

Deno.test("rejects non-UTC scheduled times", () => {
  if (parsePost({ ...validPost, scheduled_at: "2026-12-01T10:00:00+03:00" }) !== null) {
    throw new Error("Expected non-UTC time to fail");
  }
});

Deno.test("rejects unsupported channels", () => {
  if (parsePost({ ...validPost, channels: ["telegram", "unsupported"] }) !== null) {
    throw new Error("Expected unsupported channel to fail");
  }
});

Deno.test("rejects empty and duplicate channel lists", () => {
  for (const channels of [[], ["telegram", "telegram"]]) {
    if (parsePost({ ...validPost, channels }) !== null) {
      throw new Error("Expected invalid channel list to fail");
    }
  }
});

Deno.test("rejects malformed JSON shapes", () => {
  for (const value of [null, [], "text", 42]) {
    if (parsePost(value) !== null) throw new Error("Expected malformed value to fail");
  }
});
