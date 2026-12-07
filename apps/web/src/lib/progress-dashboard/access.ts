/**
 * Who may open the private dashboard: only a signed-in person whose primary email is listed in
 * `ADMIN_PROGRESS_EMAILS` (comma-separated). Anyone else is shown a 404, so the page's existence
 * is not revealed. An unset or empty list admits nobody.
 */
export function isAdminProgressEmail(
  email: string | null | undefined,
  list: string | undefined = process.env.ADMIN_PROGRESS_EMAILS,
): boolean {
  if (!email || !list) return false;
  const wanted = email.trim().toLowerCase();
  if (!wanted) return false;
  return list
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
    .includes(wanted);
}
