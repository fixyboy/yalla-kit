import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { buildAdminListHref } from "@/lib/admin/list-query";

export function AdminPagination({
  path,
  page,
  pageSize,
  total,
  query,
  previousLabel,
  nextLabel,
  summary,
}: {
  path: string;
  page: number;
  pageSize: number;
  total: number;
  query: string;
  previousLabel: string;
  nextLabel: string;
  summary: string;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label={summary}
      className="mt-5 flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-sm text-muted-foreground">{summary}</p>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Button asChild size="sm" variant="outline">
            <Link href={buildAdminListHref(path, page - 1, query)}>
              {previousLabel}
            </Link>
          </Button>
        ) : (
          <Button size="sm" variant="outline" disabled>
            {previousLabel}
          </Button>
        )}
        {page < totalPages ? (
          <Button asChild size="sm" variant="outline">
            <Link href={buildAdminListHref(path, page + 1, query)}>
              {nextLabel}
            </Link>
          </Button>
        ) : (
          <Button size="sm" variant="outline" disabled>
            {nextLabel}
          </Button>
        )}
      </div>
    </nav>
  );
}
