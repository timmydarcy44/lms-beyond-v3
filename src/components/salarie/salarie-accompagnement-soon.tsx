import {
  SALARIE_PAGE_KICKER,
  SALARIE_PAGE_LEAD,
  SALARIE_PAGE_SHELL,
  SALARIE_PAGE_TITLE,
} from "@/lib/salarie/connect-nav";

export function SalarieAccompagnementSoon() {
  return (
    <div className={SALARIE_PAGE_SHELL}>
      <p className={SALARIE_PAGE_KICKER}>Prochainement</p>
      <h1 className={SALARIE_PAGE_TITLE}>Accompagnement</h1>
      <p className={SALARIE_PAGE_LEAD}>Cette partie n’est pas encore ouverte.</p>
    </div>
  );
}
