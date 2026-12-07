import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { currentUser } from '@clerk/nextjs/server';
import { isAdminProgressEmail } from '@/lib/progress-dashboard/access';
import { PROGRESS_REVALIDATE_SECONDS } from '@/lib/progress-dashboard/config';
import { loadProgressData } from '@/lib/progress-dashboard/data';
import { loadMembersSummary } from '@/lib/progress-dashboard/members';
import { londonToday } from '@/lib/progress-dashboard/calc';
import { Dashboard, Unavailable } from './dashboard';

/**
 * Private App Progress dashboard. Reads its data from Notion (see lib/progress-dashboard) and is
 * ported from the approved design file. Only a signed-in person whose primary email is in
 * ADMIN_PROGRESS_EMAILS can open it; everyone else gets a 404. Not linked from any navigation,
 * not in the sitemap, and marked noindex.
 */
export const revalidate = PROGRESS_REVALIDATE_SECONDS;

export const metadata: Metadata = {
  title: 'TNSI App Progress',
  robots: { index: false, follow: false, nocache: true },
};

export default async function AdminProgressPage() {
  // Admin check first: nothing below (Notion, database) runs for anyone who is not allowed.
  const user = await currentUser();
  const primary = user?.primaryEmailAddress;
  const verified = primary?.verification?.status === 'verified';
  if (!user || !verified || !isAdminProgressEmail(primary?.emailAddress)) notFound();

  const loaded = await loadProgressData();
  if (!loaded) return <Unavailable />;

  let { data } = loaded;
  const today = londonToday();
  if (today >= data.launchDate) {
    data = { ...data, members: await loadMembersSummary() };
  }
  return <Dashboard data={data} stale={loaded.stale} today={today} />;
}
