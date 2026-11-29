import { cn } from "@/lib/utils";
import { loadSeoPage, webpageJsonLd } from "@/lib/seo/byound-seo";

type Props = {
  path: string;
  tone?: "dark" | "light";
  includeJsonLd?: boolean;
};

export async function SeoOnPageBlock({ path, tone = "dark", includeJsonLd = true }: Props) {
  const seo = await loadSeoPage(path);
  const faq = seo.faq.filter((item) => item.question.trim() && item.answer.trim());
  const dark = tone === "dark";

  return (
    <>
      {includeJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(webpageJsonLd(seo)) }}
        />
      ) : null}
      {faq.length >= 2 ? (
        <section
          className={cn(
            "border-t px-5 py-16 sm:px-8 lg:px-10",
            dark ? "border-white/10 bg-[#070b1f] text-white" : "border-black/[0.06] bg-edge-cream text-edge-black-deep",
          )}
        >
          <div className="mx-auto max-w-5xl">
            {seo.ai_summary.trim() ? (
              <div className="mb-12">
                <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">En résumé</h2>
                <p className={cn("mt-4 max-w-3xl text-base leading-relaxed", dark ? "text-white/65" : "text-black/55")}>
                  {seo.ai_summary.trim()}
                </p>
              </div>
            ) : null}
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Questions fréquentes</h2>
            <div className="mt-8 space-y-4">
              {faq.map((item) => (
                <article
                  key={item.question}
                  className={cn(
                    "rounded-2xl border px-5 py-5",
                    dark ? "border-white/10 bg-white/[0.03]" : "border-black/[0.06] bg-white",
                  )}
                >
                  <h3 className="font-semibold">{item.question}</h3>
                  <p className={cn("mt-2 text-sm leading-relaxed", dark ? "text-white/65" : "text-black/50")}>
                    {item.answer}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
