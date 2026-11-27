export type PostCreate = {
  content: string;
  scheduled_at: string;
  channels: string[];
};

const allowedChannels = new Set(["telegram", "vk", "dzen"]);
const utcDateTimePattern =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|\+00:00)$/;

export function parsePost(value: unknown): PostCreate | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;

  const post = value as Record<string, unknown>;
  if (
    typeof post.content !== "string" ||
    post.content.trim().length === 0 ||
    post.content.length > 4096
  ) return null;

  if (
    typeof post.scheduled_at !== "string" ||
    !utcDateTimePattern.test(post.scheduled_at) ||
    !Number.isFinite(Date.parse(post.scheduled_at))
  ) return null;

  if (
    !Array.isArray(post.channels) ||
    post.channels.length < 1 ||
    !post.channels.every(
      (channel) => typeof channel === "string" && allowedChannels.has(channel),
    ) ||
    new Set(post.channels).size !== post.channels.length
  ) return null;

  return {
    content: post.content,
    scheduled_at: post.scheduled_at,
    channels: post.channels as string[],
  };
}
