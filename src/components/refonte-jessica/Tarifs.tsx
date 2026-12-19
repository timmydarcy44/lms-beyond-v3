import Cadre from "./Cadre";
import { RDV, TARIFS } from "./config";

export default function Tarifs() {
  return (
    <Cadre>
      <section>
        <div className="c-h jc-tarifs-bloc">
          <h1 className="jc-tarifs-titre">Tarifs</h1>
          <p className="jc-tarifs-texte-2">
            Tout commence par une première consultation. La suite est définie ensemble, selon les besoins.
          </p>
        </div>
      </section>

      <section>
        <div className="jc-tarifs-bloc-2">
          <div className="c-b jc-tarifs-bloc-3">
            <article className="jc-tarifs-carte">
              <h2 className="jc-tarifs-titre-2">Première consultation</h2>
              <p className="jc-tarifs-texte-3">{"95\u00a0€"}</p>
              <p className="jc-tarifs-texte-4">Un premier échange sur la situation, les ressources et les objectifs.</p>
            </article>
            <article className="jc-tarifs-carte-2">
              <h2 className="jc-tarifs-titre-2">Bilan neuroéducatif fonctionnel</h2>
              <p className="jc-tarifs-texte-3">Sur mesure</p>
              <p className="jc-tarifs-texte-4">
                Distinct de la première consultation, il est proposé selon les besoins. Il ne constitue pas un diagnostic.
              </p>
            </article>
          </div>
          <h2 className="jc-tarifs-titre-3">Les accompagnements</h2>
          <ul className="jc-consultations-liste">
            {TARIFS.map((t) => (
              <li key={t.nom} className="c-r jc-tarifs-ligne">
                <h3 className="jc-consultations-sous-titre">{t.nom}</h3>
                <p className="jc-consultations-texte">{t.detail}</p>
                {t.prix && <p className="jc-tarifs-texte">{t.prix}</p>}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="jc-tarifs-fond">
        <div className="c-p t-cta jc-tarifs-bloc-4">
          <div>
            <h2 className="jc-tarifs-titre-4">Parlons de votre situation</h2>
            <p className="jc-tarifs-texte-5">
              Une démarche éducative et neuroéducative, complémentaire aux suivis médicaux, psychologiques et paramédicaux, sans s’y substituer.
            </p>
          </div>
          <div className="jc-tarifs-bloc-5"><a className="b-l jc-accueil-lien" href={RDV}>Prendre rendez-vous</a></div>
        </div>
      </section>
    </Cadre>
  );
}
