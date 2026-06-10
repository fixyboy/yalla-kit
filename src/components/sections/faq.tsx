import { getTranslations } from "next-intl/server";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

/**
 * FAQ accordion. Copy lives in messages under `sections.faq`
 * (title, subtitle, items array of {question, answer}).
 */
export async function Faq() {
  const t = await getTranslations("sections.faq");
  const items = t.raw("items") as { question: string; answer: string }[];

  return (
    <section className="border-t border-foreground/10">
      <div className="mx-auto max-w-3xl px-6 py-24">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight">{t("title")}</h2>
          <p className="mt-3 text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Accordion type="single" collapsible className="mt-10">
          {items.map((item, index) => (
            <AccordionItem key={item.question} value={`item-${index}`}>
              <AccordionTrigger className="text-start">
                {item.question}
              </AccordionTrigger>
              <AccordionContent className="text-foreground/70">
                {item.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
