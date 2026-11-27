"""Send a harmless database RPC request to keep a Supabase Free project active."""

from __future__ import annotations

import json
import os
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


def main() -> None:
    """Call the public, harmless sender_keepalive RPC once."""
    supabase_url = os.environ["SUPABASE_URL"].rstrip("/")
    publishable_key = os.environ["SUPABASE_PUBLISHABLE_KEY"]

    request = Request(
        f"{supabase_url}/rest/v1/rpc/sender_keepalive",
        data=b"{}",
        headers={
            "apikey": publishable_key,
            "Authorization": f"Bearer {publishable_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        method="POST",
    )

    try:
        with urlopen(request, timeout=20) as response:
            payload = json.loads(response.read().decode("utf-8"))
            if response.status != 200 or payload != 1:
                raise RuntimeError(
                    f"Unexpected keep-alive response: HTTP {response.status}, {payload!r}"
                )
    except HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Supabase returned HTTP {exc.code}: {body}") from exc
    except URLError as exc:
        raise RuntimeError(f"Could not reach Supabase: {exc.reason}") from exc

    print("Supabase keep-alive request succeeded.")


if __name__ == "__main__":
    main()
