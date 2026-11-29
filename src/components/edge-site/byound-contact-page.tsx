import { ByoundContactForm } from "@/components/edge-site/byound-contact-form";

export function ByoundContactPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-edge-cream px-5 pb-10 pt-28 text-edge-black-deep sm:px-8 sm:pb-12 sm:pt-32 lg:px-10 lg:pt-36">
        <div className="mx-auto max-w-3xl">
          <p className="text-[10px] font-medium uppercase tracking-[0.25em] text-edge-accent">Contact</p>
          <h1 className="mt-4 text-[clamp(2rem,4.5vw,3.25rem)] font-semibold leading-[1.1] tracking-[-0.03em]">
            Parlons de votre projet.
          </h1>
          <p className="mt-6 text-base leading-relaxed text-black/50 sm:text-lg">
            Laissez vos coordonnées et un message. L’équipe Byound vous répond sous 48 h, que vous soyez un
            particulier ou une entreprise.
          </p>
        </div>
      </section>
      <section className="bg-white px-5 py-12 sm:px-8 sm:py-16 lg:px-10">
        <div className="mx-auto max-w-3xl">
          <ByoundContactForm />
        </div>
      </section>
    </>
  );
}
