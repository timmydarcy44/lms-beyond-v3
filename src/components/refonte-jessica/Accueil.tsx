import Image from "next/image";
import Link from "next/link";
import Avis from "./Avis";
import Cadre from "./Cadre";
import { AFFICHER_BYOUND_CARE, RDV } from "./config";

export default function Accueil() {
  return (
    <Cadre>
      <section className="h jc-accueil-fond">
        <div className="h-p jc-accueil-bloc">
          <Image
            src="https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/jessica%20contentin/IMG_2947.jpeg"
            alt="Une femme de dos en manteau noir, un café à la main, dans une rue de Paris"
            width={1700}
            height={2123}
            sizes="(max-width: 620px) 100vw, 56vw"
            className="jc-accueil-photo"
            priority
          />
        </div>
        <div className="h-d jc-accueil-bloc-2">
          <p className="jc-accueil-texte">Jessica Contentin</p>
          <h1 className="jc-accueil-titre">{"Professeure certifiée en\u00a0santé"}</h1>
          <p className="jc-accueil-texte-2">Neuroéducation & psychopédagogie</p>
          <p className="jc-accueil-texte-3">
            Comprendre les mécanismes cognitifs pour individualiser les stratégies d’apprentissage.
          </p>
          <p className="jc-accueil-texte-4">
            Une approche fondée sur les neurosciences cognitives, les sciences de la santé et les sciences de l’éducation.
          </p>
          <div className="h-b jc-accueil-bloc-3">
            <a className="b-l jc-accueil-lien" href={RDV}>Prendre rendez-vous</a>
            <p className="jc-accueil-texte-5">
              <strong className="jc-pied-fort">Cabinet indépendant de neuroéducation</strong>
              <br />
              Bretteville-sur-Odon · Caen
            </p>
          </div>
        </div>
      </section>

      <section id="cabinet">
        <div className="p jc-cabinet-bloc">
          <div>
            <h2 className="jc-cabinet-titre">À l’intersection de la santé et de l’éducation</h2>
            <p className="jc-cabinet-texte">
              Professeure certifiée de l’Éducation nationale, spécialité sciences et techniques médico-sociales
            </p>
            <Link className="m-link jc-cabinet-lien" href="/jessica-contentin/a-propos"><span>Mon parcours</span></Link>
          </div>
          <dl className="p-f jc-cabinet-liste">
            <div className="jc-cabinet-bloc-2">
              <dt className="jc-cabinet-terme">Concours national</dt>
              <dd className="jc-cabinet-detail">Lauréate du concours de recrutement des professeurs certifiés (CAPET).</dd>
            </div>
            <div className="jc-cabinet-bloc-2">
              <dt className="jc-cabinet-terme">Double cursus universitaire</dt>
              <dd className="jc-cabinet-detail">Validé par deux Masters complémentaires.</dd>
            </div>
            <div className="jc-cabinet-bloc-2">
              <dt className="jc-cabinet-terme">Certification</dt>
              <dd className="jc-cabinet-detail">Neuroéducation et psychopédagogie.</dd>
            </div>
            <div className="jc-cabinet-bloc-2">
              <dt className="jc-cabinet-terme">{"Byound\u00a0Business"}</dt>
              <dd className="jc-cabinet-detail">
                Fondatrice, présidente et directrice pédagogique de cet organisme de formation professionnelle.
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section id="domaines" className="jc-expertise-fond">
        <div className="jc-expertise-bloc">
          <h2 className="jc-expertise-titre">Mon expertise</h2>
          <ul className="m-grid t-car jc-expertise-liste">
            <li>
              <Link href="/specialites/strategie-apprentissage" className="jc-domaine">
                <div className="jc-expertise-bloc-2">
                  <Image
                    src="https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/jessica%20contentin/01_Apprentissages_et_metacognition.png"
                    alt="Un carnet de notes ouvert sur des schémas du cerveau"
                    width={1000}
                    height={576}
                    sizes="(max-width: 620px) 206px, 25vw"
                    className="jc-expertise-photo"
                  />
                </div>
                <h3 className="m-ct jc-expertise-sous-titre">Apprentissages et métacognition</h3>
              </Link>
            </li>
            <li className="g-b">
              <Link href="/specialites/tnd" className="jc-domaine">
                <div className="jc-expertise-bloc-2">
                  <Image
                    src="https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/jessica%20contentin/02_Formes_geometriques.png"
                    alt="Une sphère, une pyramide, un cube et un cylindre en bois clair"
                    width={900}
                    height={932}
                    sizes="(max-width: 620px) 206px, 25vw"
                    className="jc-expertise-photo-2"
                  />
                </div>
                <h3 className="m-ct jc-expertise-sous-titre">Neurodéveloppement</h3>
              </Link>
            </li>
            <li>
              <Link href="/programmes/comprendre-son-fonctionnement" className="jc-domaine">
                <div className="jc-expertise-bloc-2">
                  <Image
                    src="https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/jessica%20contentin/03_Carnet_et_tasse.png"
                    alt="Un crayon sur un carnet fermé, à côté d’une tasse"
                    width={900}
                    height={949}
                    sizes="(max-width: 620px) 206px, 25vw"
                    className="jc-expertise-photo-3"
                  />
                </div>
                <h3 className="m-ct jc-expertise-sous-titre">Fonctionnement cognitif</h3>
              </Link>
            </li>
            <li className="g-b">
              <Link href="/specialites/regulation-emotionnelle" className="jc-domaine">
                <div className="jc-expertise-bloc-2">
                  <Image
                    src="https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/jessica%20contentin/04_Regulation_emotionnelle.png"
                    alt="Une branche de gypsophile devant un mur clair"
                    width={900}
                    height={936}
                    sizes="(max-width: 620px) 206px, 25vw"
                    className="jc-expertise-photo-4"
                  />
                </div>
                <h3 className="m-ct jc-expertise-sous-titre">Régulation émotionnelle</h3>
              </Link>
            </li>
          </ul>
        </div>
      </section>

      <section id="seances">
        <div className="jc-expertise-bloc">
          <h2 className="jc-consultations-titre">Consultations et accompagnements</h2>
          <ul className="jc-consultations-liste">
            <li className="c-r c-s jc-consultations-ligne">
              <h3 className="jc-consultations-sous-titre">Bilan neuroéducatif fonctionnel</h3>
              <p className="jc-consultations-texte">Proposé selon les besoins. Il ne constitue pas un diagnostic.</p>
            </li>
            <li className="c-r c-s jc-consultations-ligne-2">
              <h3 className="jc-consultations-sous-titre">Séance de suivi neuroéducatif</h3>
              <p className="jc-consultations-texte">Stratégies, observation de la progression et ajustements.</p>
            </li>
            <li className="c-r c-s jc-consultations-ligne-2">
              <h3 className="jc-consultations-sous-titre">Guidance parentale</h3>
              <p className="jc-consultations-texte">Repères et outils concrets pour le quotidien.</p>
            </li>
            <li className="c-r c-s jc-consultations-ligne-2">
              <h3 className="jc-consultations-sous-titre">Évaluation des stratégies métacognitives</h3>
              <p className="jc-consultations-texte">Repérer comment on apprend, mémorise et s’organise.</p>
            </li>
            <li className="c-r c-s jc-consultations-ligne-2">
              <h3 className="jc-consultations-sous-titre">Accompagnement à l’orientation</h3>
              <p className="jc-consultations-texte">Compétences, projet, Parcoursup et poursuite d’études.</p>
            </li>
            <li className="c-r c-s jc-consultations-ligne-2">
              <h3 className="jc-consultations-sous-titre">Parcours pédagogiques individualisés</h3>
              <p className="jc-consultations-texte">Autour d’un objectif, d’un examen ou d’un diplôme.</p>
            </li>
          </ul>
          <div className="c-p jc-consultations-bloc">
            <div>
              <p className="jc-consultations-texte-2">{"Première consultation\u00a0: 95\u00a0€"}</p>
              <p className="jc-consultations-texte-3">
                Un premier échange sur la situation, les ressources et les objectifs. La suite est définie ensemble, selon les besoins.
              </p>
            </div>
            <Link className="b-d jc-consultations-lien" href="/jessica-contentin/consultations">Voir les tarifs</Link>
          </div>
        </div>
      </section>

      <section id="methode" className="jc-methode-fond">
        <div className="jc-methode-bloc">
          <div className="c-h jc-methode-bloc-2">
            <h2 className="jc-cabinet-titre">Comprendre d’abord, accompagner ensuite</h2>
            <p className="jc-methode-texte">
              Une démarche éducative et neuroéducative, complémentaire aux suivis médicaux, psychologiques et paramédicaux, sans s’y substituer.
            </p>
          </div>
          <ol className="c-m jc-methode-liste">
            <li>
              <p className="jc-methode-texte-2" aria-hidden="true">1</p>
              <h3 className="jc-methode-sous-titre">Comprendre le fonctionnement de chacun</h3>
              <p className="jc-methode-texte-3">
                <strong className="jc-pied-fort">Analyse fonctionnelle.</strong>
                {" Comprendre les ressources, les besoins et les particularités du fonctionnement cognitif, attentionnel et émotionnel."}
              </p>
            </li>
            <li>
              <p className="jc-methode-texte-2" aria-hidden="true">2</p>
              <h3 className="jc-methode-sous-titre">Choisir des stratégies sur mesure</h3>
              <p className="jc-methode-texte-3">
                <strong className="jc-pied-fort">Individualisation et mise en œuvre.</strong>
                {" Identifier les stratégies adaptées, puis mobiliser des outils cognitifs, métacognitifs, pédagogiques et psychoéducatifs."}
              </p>
            </li>
            <li>
              <p className="jc-methode-texte-2" aria-hidden="true">3</p>
              <h3 className="jc-methode-sous-titre">Progresser et ajuster dans la durée</h3>
              <p className="jc-methode-texte-3">
                <strong className="jc-pied-fort">Évaluation et ajustement.</strong>
                {" Observer la progression, ajuster les stratégies et consolider les compétences."}
              </p>
            </li>
          </ol>
          <Avis />
        </div>
      </section>

      <section>
        <div className="ch jc-chacun-bloc">
          <div className="ch-c jc-chacun-bloc-2">
            <div className="jc-chacun-bloc-3">
              <Image
                src="https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/jessica%20contentin/05_Cartes_des_emotions.png"
                alt="Six cartes dessinées représentant des émotions"
                width={1122}
                height={1402}
                sizes="(max-width: 620px) 82vw, 40vw"
                className="jc-chacun-photo"
              />
            </div>
            <div className="jc-chacun-bloc-4">
              <Image
                src="https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/jessica%20contentin/06_Lunettes_et_carnet.png"
                alt="Des lunettes sur un livre blanc et un stylo plume"
                width={1360}
                height={738}
                sizes="(max-width: 620px) 62vw, 30vw"
                className="jc-chacun-photo-2"
              />
            </div>
          </div>
          <div>
            <h2 className="jc-chacun-titre">Un accompagnement pour chacun</h2>
            <h3 className="jc-chacun-sous-titre">Pour votre enfant</h3>
            <p className="jc-chacun-texte">
              Mieux comprendre comment il apprend, et trouver des repères concrets pour la maison et l’école.
            </p>
            <h3 className="jc-chacun-sous-titre-2">Pour vos études</h3>
            <p className="jc-chacun-texte-2">Méthode de travail, mémorisation, gestion du stress et projet d’orientation.</p>
            <Link className="b-d jc-menu-lien-2" href="/#seances">Voir les consultations</Link>
          </div>
        </div>
      </section>

      <section id="ressources" className="jc-nevo-fond">
        <div className="nv jc-nevo-bloc">
          <div className="nv-i jc-nevo-bloc-2">
            <video
              className="jc-nevo-photo"
              src="https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/jessica%20contentin/video%20nevo.mp4"
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              aria-label="L’application Nevo sur ordinateur et téléphone"
            />
          </div>
          <div className="jc-nevo-bloc-3">
            <h2 className="jc-chacun-titre">L’accompagnement continue à la maison</h2>
            <p className="jc-nevo-texte">
              Retrouvez dans Nevo des ressources personnalisées, des exercices et des outils numériques pour poursuivre les stratégies mises en place lors des séances.
            </p>
            <Link className="b-d jc-menu-lien-2" href="/ressources/application-neuro-adaptee">Découvrir Nevo</Link>
          </div>
        </div>
      </section>

      <section id="contact">
        <div className="ct jc-contact-bloc">
          <div>
            <h2 className="jc-contact-titre">Parlons de votre situation</h2>
            <p className="jc-contact-texte">
              Une première consultation permet de préciser les besoins, les objectifs et la suite.
            </p>
            <a className="b-d jc-menu-lien-2" href={RDV}>Prendre rendez-vous</a>
          </div>
          <div className="ct-i jc-contact-bloc-2">
            <video
              className="jc-contact-photo"
              src="https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/jessica%20contentin/IMG_0972.MOV"
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              aria-label="Des lunettes posées sur un livre noir, sur un bureau"
            />
          </div>
        </div>
      </section>

      <section>
        <div className="jc-expertise-bloc">
          <h2 className="jc-definition-titre">La neuroéducation, en deux mots</h2>
          <p className="jc-definition-texte">
            Elle s’appuie sur les neurosciences cognitives, les sciences de la santé et les sciences de l’éducation pour comprendre comment chacun apprend, et adapter les stratégies à son fonctionnement.
          </p>
        </div>
      </section>

      {AFFICHER_BYOUND_CARE && (
        <section id="reseau" className="jc-expertise-fond">
          <div className="rz jc-reseau-bloc">
            <a className="jc-reseau-lien" href="https://www.byoundcare.fr">
              <Image
                src="/refonte-jessica/logo-byound-care-blanc.png"
                alt="Byound Care"
                width={812}
                height={152}
                sizes="212px"
                className="jc-reseau-photo"
              />
            </a>
            <p className="jc-consultations-texte">
              <strong className="jc-pied-fort">{"Cabinet indépendant, membre fondateur du réseau Byound\u00a0Care."}</strong>
              <br />
              Mutualisation des expertises, des ressources et des outils professionnels.
            </p>
          </div>
        </section>
      )}
    </Cadre>
  );
}
