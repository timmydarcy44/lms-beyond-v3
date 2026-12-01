import type { PlateformeSpaceId } from "@/lib/plateforme/plateforme-hub";

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-[220px] overflow-hidden rounded-[20px] border border-white/10 bg-[#0B1228] p-3">
      <div className="mb-2 flex items-center gap-1.5" aria-hidden>
        <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
        <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
        <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
      </div>
      {children}
    </div>
  );
}

function TestCaption() {
  return <p className="mt-2 text-[10px] text-white/35">Illustration · données de test</p>;
}

function RhPreview() {
  return (
    <Frame>
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">Tableau de bord</p>
        <span className="rounded-full bg-[#6E5BFF]/30 px-2 py-0.5 text-[10px] text-[#C9C2FF]">RH</span>
      </div>
      <p className="mt-2 text-sm font-semibold text-white">Camille Martin</p>
      <p className="text-[11px] text-white/50">Exemple · atelier démo</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {[
          { n: "12", l: "Collaborateurs" },
          { n: "4", l: "Parcours ouverts" },
          { n: "9", l: "Badges" },
        ].map((item) => (
          <div key={item.l} className="rounded-lg bg-white/5 px-2 py-2">
            <p className="text-sm font-semibold text-white">{item.n}</p>
            <p className="text-[10px] text-white/45">{item.l}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 space-y-1.5">
        {["Entretien planifié · Léo A.", "Objectif validé · Inès B.", "Offre ouverte · Assistant commercial"].map(
          (row) => (
            <div key={row} className="rounded-lg bg-white/5 px-3 py-2 text-[12px] text-white/80">
              {row}
            </div>
          ),
        )}
      </div>
      <TestCaption />
    </Frame>
  );
}

function ApprenantPreview() {
  return (
    <Frame>
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">Mon parcours</p>
      <p className="mt-2 text-sm font-semibold text-white">IA générative en équipe</p>
      <p className="mt-1 text-[12px] text-white/55">Module 2 / 5 · exemple</p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full w-2/5 rounded-full bg-[#2D7BE0]" />
      </div>
      <div className="mt-3 space-y-1.5">
        {["Mes compétences", "Mes tests", "Byound Care"].map((row) => (
          <div key={row} className="rounded-lg bg-white/5 px-3 py-2 text-[12px] text-white/80">
            {row}
          </div>
        ))}
      </div>
      <TestCaption />
    </Frame>
  );
}

function TuteurPreview() {
  return (
    <Frame>
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">Missions à valider</p>
      <p className="mt-2 text-sm font-semibold text-white">Livret · période 2</p>
      <div className="mt-3 space-y-1.5">
        {[
          { t: "Compte-rendu client", s: "À valider" },
          { t: "Point hebdo", s: "Fait" },
          { t: "Absence signalée", s: "Vu" },
        ].map((row) => (
          <div key={row.t} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2">
            <span className="text-[12px] text-white/80">{row.t}</span>
            <span className="text-[10px] text-[#8FE0B0]">{row.s}</span>
          </div>
        ))}
      </div>
      <TestCaption />
    </Frame>
  );
}

function FormateurPreview() {
  return (
    <Frame>
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">Backstage</p>
      <p className="mt-2 text-sm font-semibold text-white">Session du 12 mars · exemple</p>
      <div className="mt-3 space-y-1.5">
        {["Émargement 8 / 8", "Quiz module 3", "Preuve à valider"].map((row) => (
          <div key={row} className="rounded-lg bg-white/5 px-3 py-2 text-[12px] text-white/80">
            {row}
          </div>
        ))}
      </div>
      <TestCaption />
    </Frame>
  );
}

function AccueilPreview() {
  return (
    <Frame>
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">Alternance</p>
      <p className="mt-2 text-sm font-semibold text-white">Entreprise d’accueil · exemple</p>
      <div className="mt-3 space-y-1.5">
        {["Tuteur désigné", "Contrat en cours", "3 missions ouvertes"].map((row) => (
          <div key={row} className="rounded-lg bg-white/5 px-3 py-2 text-[12px] text-white/80">
            {row}
          </div>
        ))}
      </div>
      <TestCaption />
    </Frame>
  );
}

function ControlPreview() {
  return (
    <Frame>
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">Byound Control</p>
      <p className="mt-2 text-sm font-semibold text-white">Demandes entrantes</p>
      <div className="mt-3 space-y-1.5">
        {["Démo · page plateforme", "Compte en onboarding", "Dossier Qualiopi"].map((row) => (
          <div key={row} className="rounded-lg bg-white/5 px-3 py-2 text-[12px] text-white/80">
            {row}
          </div>
        ))}
      </div>
      <TestCaption />
    </Frame>
  );
}

export function PlateformeSpacePreview({ id }: { id: PlateformeSpaceId }) {
  if (id === "rh") return <RhPreview />;
  if (id === "apprenant") return <ApprenantPreview />;
  if (id === "tuteur") return <TuteurPreview />;
  if (id === "formateur") return <FormateurPreview />;
  if (id === "accueil") return <AccueilPreview />;
  return <ControlPreview />;
}
