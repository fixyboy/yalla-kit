"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { DocListing } from "@/lib/docs";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function DocsSearch({
  docs,
  searchPlaceholder,
  noResults,
}: {
  docs: DocListing[];
  searchPlaceholder: string;
  noResults: string;
}) {
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return docs;
    return docs.filter((doc) =>
      [doc.title, doc.description, doc.section ?? "", doc.slug]
        .join(" ")
        .toLocaleLowerCase()
        .includes(normalized),
    );
  }, [docs, query]);

  return (
    <div className="mt-8">
      <div className="relative">
        <Search className="pointer-events-none absolute inset-inline-start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={searchPlaceholder}
          className="ps-9"
        />
      </div>

      {results.length === 0 ? (
        <p className="mt-10 text-center text-muted-foreground">{noResults}</p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {results.map((doc) => (
            <Link key={doc.slug} href={`/docs/${doc.slug}`}>
              <Card className="h-full transition-colors hover:bg-muted/50">
                <CardHeader>
                  {doc.section && (
                    <p className="text-xs font-medium text-primary">
                      {doc.section}
                    </p>
                  )}
                  <CardTitle className="text-xl">{doc.title}</CardTitle>
                  <CardDescription>{doc.description}</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
