import { getTranslations } from "next-intl/server";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

/**
 * Testimonial cards. Copy lives in messages under `sections.testimonials`
 * (title, subtitle, items array of {quote, name, role}).
 */
export async function Testimonials() {
  const t = await getTranslations("sections.testimonials");
  const items = t.raw("items") as {
    quote: string;
    name: string;
    role: string;
  }[];

  return (
    <section className="border-t border-foreground/10">
      <div className="mx-auto max-w-5xl px-6 py-24">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight">{t("title")}</h2>
          <p className="mt-3 text-muted-foreground">{t("subtitle")}</p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {items.map((item) => (
            <Card key={item.name}>
              <CardContent className="flex h-full flex-col justify-between gap-6 text-start">
                <blockquote className="text-sm leading-relaxed">
                  &ldquo;{item.quote}&rdquo;
                </blockquote>
                <figcaption className="flex items-center gap-3">
                  <Avatar>
                    <AvatarFallback>{item.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-semibold">{item.name}</p>
                    <p className="text-xs text-muted-foreground">{item.role}</p>
                  </div>
                </figcaption>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
