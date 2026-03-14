/**
 * lib/whop.ts
 * Server-side helpers for interacting with the Whop REST API.
 * These run in Next.js Server Components / Route Handlers only.
 */

const WHOP_API_BASE = "https://api.whop.com/v2";

interface WhopUser {
  id: string;
  email: string;
  username: string;
  profile_pic_url: string | null;
}

interface WhopMembership {
  id: string;
  status: "active" | "past_due" | "canceled" | "trialing" | "expired";
  product_id: string;
  user_id: string;
  valid: boolean;
}

interface WhopLesson {
  id: string;
  title: string;
  content_type: string;
  // The video embed URL Whop provides for native-hosted videos
  embed_url?: string;
  // Direct video URL (may require token)
  video_url?: string;
}

// ─── User ───────────────────────────────────────────────────────────────────

/**
 * Fetch the currently authenticated user's profile.
 * Pass the user's OAuth access token (from the Whop SDK / query param).
 */
export async function getWhopUser(accessToken: string): Promise<WhopUser> {
  const res = await fetch(`${WHOP_API_BASE}/me`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    // Don't cache — always fresh
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Failed to fetch Whop user: ${res.status} — ${body}`);
  }

  const data = await res.json();
  return data as WhopUser;
}

// ─── Membership ──────────────────────────────────────────────────────────────

/**
 * Fetch and validate a user's membership.
 * Returns the membership object so we can check `status`.
 */
export async function getWhopMembership(
  accessToken: string,
  membershipId: string
): Promise<WhopMembership> {
  const res = await fetch(`${WHOP_API_BASE}/memberships/${membershipId}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch membership: ${res.status}`);
  }

  const data = await res.json();
  return data as WhopMembership;
}

/**
 * Convenience: returns true only when membership is active or trialing.
 */
export function isMembershipActive(membership: WhopMembership): boolean {
  return membership.status === "active" || membership.status === "trialing";
}

// ─── Content ─────────────────────────────────────────────────────────────────

/**
 * Fetch a single lesson by ID.
 * Used to get the video embed URL for the secure player.
 */
export async function getWhopLesson(
  accessToken: string,
  lessonId: string
): Promise<WhopLesson> {
  const res = await fetch(`${WHOP_API_BASE}/content/${lessonId}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch lesson: ${res.status}`);
  }

  const data = await res.json();
  return data as WhopLesson;
}

/**
 * List all lessons in a product/course.
 */
export async function getWhopCourseContent(
  accessToken: string,
  productId: string
): Promise<WhopLesson[]> {
  const res = await fetch(
    `${WHOP_API_BASE}/content?product_id=${productId}&per_page=50`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    }
  );

  if (!res.ok) {
    throw new Error(`Failed to fetch course content: ${res.status}`);
  }

  const data = await res.json();
  // Whop paginates with a `data` wrapper
  return (data.data ?? data) as WhopLesson[];
}
