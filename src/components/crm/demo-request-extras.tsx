import { demoCompanySizeLabel, demoInterestLabels } from "@/lib/edge-site/demo-request";

export function DemoRequestExtras({
  companySize,
  interests,
  className,
}: {
  companySize?: string | null;
  interests?: string[] | null;
  className?: string;
}) {
  const size = demoCompanySizeLabel(companySize);
  const labels = demoInterestLabels(interests);
  if (!size && !labels.length) return null;

  return (
    <div className={className}>
      {size ? (
        <p>
          <span className="font-semibold">Effectif : </span>
          {size}
        </p>
      ) : null}
      {labels.length ? (
        <p>
          <span className="font-semibold">Intérêts : </span>
          {labels.join(" · ")}
        </p>
      ) : null}
    </div>
  );
}
