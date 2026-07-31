export function serializeStructuredData(data: unknown) {
  return JSON.stringify(data).replaceAll("<", "\\u003c");
}

/** Safe JSON-LD renderer for trusted, server-built schema objects. */
export function StructuredData({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeStructuredData(data) }}
    />
  );
}
