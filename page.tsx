/**
 * app/experience/page.tsx
 *
 * This is the "Experience Path" Whop loads inside an iframe when a student
 * opens a lesson. The flow is:
 *
 *  1. Whop appends ?token=<JWT>&lesson_id=<id>&membership_id=<id> to the URL.
 *  2. We validate the token by calling the Whop /me endpoint.
 *  3. We validate the membership is active.
 *  4. We fetch the lesson's embed URL.
 *  5. We render <SecureVideoPlayer> with the embed URL + student email.
 *
 * Everything above the <SecureVideoPlayer> runs on the SERVER — the student
 * never sees the raw API token in client-side JS.
 */

import { redirect } from "next/navigation";
import SecureVideoPlayer from "@/components/SecureVideoPlayer";
import {
  getWhopUser,
  getWhopMembership,
  getWhopLesson,
  isMembershipActive,
} from "@/lib/whop";
import styles from "./experience.module.css";

interface PageProps {
  searchParams: {
    /** Short-lived Whop OAuth token for this student session */
    token?: string;
    /** The lesson the student clicked */
    lesson_id?: string;
    /** The student's membership to validate */
    membership_id?: string;
  };
}

export default async function ExperiencePage({ searchParams }: PageProps) {
  const { token, lesson_id, membership_id } = searchParams;

  // ── 1. Guard: require all params ────────────────────────────────────────
  if (!token || !lesson_id || !membership_id) {
    redirect("/access-denied?reason=missing_params");
  }

  // ── 2. Identify the viewer ───────────────────────────────────────────────
  let user;
  try {
    user = await getWhopUser(token);
  } catch {
    redirect("/access-denied?reason=invalid_token");
  }

  // ── 3. Validate membership ───────────────────────────────────────────────
  let membership;
  try {
    membership = await getWhopMembership(token, membership_id);
  } catch {
    redirect("/access-denied?reason=membership_fetch_failed");
  }

  if (!isMembershipActive(membership)) {
    redirect("/access-denied?reason=inactive_membership");
  }

  // ── 4. Fetch lesson content ──────────────────────────────────────────────
  let lesson;
  try {
    lesson = await getWhopLesson(token, lesson_id);
  } catch {
    redirect("/access-denied?reason=lesson_not_found");
  }

  const embedUrl = lesson.embed_url ?? lesson.video_url;

  if (!embedUrl) {
    // Lesson exists but has no video — show a message instead of an error
    return (
      <main className={styles.container}>
        <div className={styles.notice}>
          <span className={styles.noticeIcon}>ℹ️</span>
          <p>This lesson doesn&apos;t contain a video.</p>
        </div>
      </main>
    );
  }

  // ── 5. Render the secured player ─────────────────────────────────────────
  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.lessonTitle}>{lesson.title}</h1>
        <span className={styles.memberBadge}>✓ Active Member</span>
      </header>

      {/* SecureVideoPlayer is a Client Component — watermark logic lives there */}
      <SecureVideoPlayer
        embedUrl={embedUrl}
        userEmail={user.email}
        userId={user.id}
      />

      <footer className={styles.footer}>
        <span className={styles.footerText}>
          Som_Futures · This content is protected. Sharing is prohibited.
        </span>
      </footer>
    </main>
  );
}
