export const ADMIN_PAGE_SIZE = 20;

export interface AdminListQuery {
  page: number;
  query: string;
  from: number;
  to: number;
}

/** Removes PostgREST filter syntax while preserving Arabic and email text. */
export function sanitizeAdminSearch(value: string | undefined) {
  return (value ?? "")
    .slice(0, 100)
    .replace(/[(),%*'"\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseAdminListQuery(
  params: { page?: string; q?: string },
  pageSize = ADMIN_PAGE_SIZE,
): AdminListQuery {
  const parsedPage = Number.parseInt(params.page ?? "1", 10);
  const page = Number.isFinite(parsedPage)
    ? Math.min(Math.max(parsedPage, 1), 100000)
    : 1;
  const query = sanitizeAdminSearch(params.q);
  const from = (page - 1) * pageSize;

  return { page, query, from, to: from + pageSize - 1 };
}

export function buildSearchOrFilter(
  columns: readonly string[],
  query: string,
) {
  if (!query) return "";
  return columns.map((column) => `${column}.ilike.%${query}%`).join(",");
}

export function buildAdminListHref(
  path: string,
  page: number,
  query: string,
) {
  const search = new URLSearchParams();
  if (query) search.set("q", query);
  if (page > 1) search.set("page", String(page));
  const suffix = search.toString();
  return suffix ? `${path}?${suffix}` : path;
}
