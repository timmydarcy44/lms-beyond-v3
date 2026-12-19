import Image from "next/image";
import Link from "next/link";
import Cadre from "./Cadre";
import VideoCabinet from "./VideoCabinet";
import { RDV } from "./config";
import "./cabinet.css";

export default function Cabinet() {
  return (
    <Cadre>
      <section className="cab-h cab-accueil-fond">
        <div className="cab-h-p cab-accueil-bloc"><VideoCabinet className="cab-vd cab-video" /></div>
        <div className="cab-h-d cab-bloc">
          <p className="cab-texte">Le cabinet</p>
          <h1 className="cab-h-m cab-titre">
            {"Un cabinet de neuroéducation à "}
            <span className="cab-mot">Bretteville-sur-Odon</span>
          </h1>
          <p className="cab-texte-2">
            Un cabinet indépendant, aux portes de Caen, pour comprendre comment chacun apprend et construire des stratégies qui lui correspondent.
          </p>
          <div className="cab-bloc-2"><a className="cab-b-l cab-accueil-lien" href={RDV}>Prendre rendez-vous</a></div>
        </div>
      </section>

      <section id="presentation">
        <div className="cab-p cab-bloc-3">
          <div>
            <h2 className="cab-titre-2">Jessica Contentin</h2>
            <p className="cab-texte-4">
              Professeure certifiée en santé
              <br />
              Neuroéducation & psychopédagogie
            </p>
          </div>
          <div>
            <p className="cab-texte-5">
              Depuis plus de dix ans, j’accompagne les enfants, les adolescents, les étudiants et leurs familles.
            </p>
            <p className="cab-texte-6">
              Ma démarche est individualisée. Elle part toujours de la compréhension du fonctionnement cognitif, attentionnel et émotionnel de la personne.
            </p>
          </div>
        </div>
      </section>

      <section id="lieu" className="cab-expertise-fond">
        <div className="cab-nv cab-bloc-2-2">
          <div className="cab-nv-i cab-nevo-bloc-2">
            <Image
              src="/refonte-jessica/cabinet-espace-enfant.jpg"
              alt="L’espace enfant du cabinet : une petite chaise, une table basse, des crayons et un tableau"
              width={1100}
              height={1140}
              sizes="(max-width: 620px) 100vw, 53vw"
              className="cab-photo"
            />
          </div>
          <div className="cab-bloc-3-2">
            <h2 className="cab-titre-2-2">Le lieu</h2>
            <div className="cab-bloc-4">
              <h3 className="cab-sous-titre">Le bureau</h3>
              <p className="cab-texte-2-2">Pour les échanges avec la personne accompagnée et sa famille.</p>
            </div>
            <div className="cab-bloc-4">
              <h3 className="cab-sous-titre">L’espace de travail</h3>
              <p className="cab-texte-2-2">
                Une grande table et un tableau, pour construire et tester les stratégies ensemble.
              </p>
            </div>
            <div className="cab-bloc-4">
              <h3 className="cab-sous-titre">L’espace enfant</h3>
              <p className="cab-texte-2-2">
                Un coin aménagé à hauteur des plus jeunes. Le jeu y sert à créer un lien de confiance et aide l’enfant à exprimer ce qu’il ressent.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="attente" className="cab-fond">
        <div className="cab-expertise-bloc">
          <div className="cab-c-h cab-bloc-5">
            <h2 className="cab-titre-2">La salle d’attente</h2>
            <p className="cab-texte-3">
              Installez-vous confortablement avant votre séance. Un café, un thé ou un chocolat vous est proposé, avec de quoi lire.
            </p>
          </div>
          <ul className="cab-sa cab-liste">
            <li className="cab-ligne">
              <svg aria-hidden="true" fill="none" height="64" stroke="#242422" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 64 64" width="64">
                <path d="M12 27h34v13a13 13 0 0 1-13 13h-8a13 13 0 0 1-13-13z" />
                <path d="M46 31h3a6.5 6.5 0 0 1 0 13h-3.6" />
                <path d="M8 58h42" />
                <path d="M23 19c-3-3 3-5 0-9M35 19c-3-3 3-5 0-9" />
              </svg>
              <h3 className="cab-sous-titre-2">Café</h3>
            </li>
            <li className="cab-ligne">
              <svg aria-hidden="true" fill="none" height="64" stroke="#242422" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 64 64" width="64">
                <path d="M8 26h42c0 15-7 25-17 25h-8C15 51 8 41 8 26z" />
                <path d="M49 30h3a6 6 0 0 1 0 12h-6" />
                <path d="M14 57h30" />
                <path d="M30 26V15c0-4 8-4 8 0v17" />
                <path d="M33.500 32h9v9h-9z" />
              </svg>
              <h3 className="cab-sous-titre-2">Thé</h3>
            </li>
            <li className="cab-ligne">
              <svg aria-hidden="true" fill="none" height="64" stroke="#242422" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 64 64" width="64">
                <path d="M13 26h32v24a6 6 0 0 1-6 6H19a6 6 0 0 1-6-6z" />
                <path d="M45 31h4a5 5 0 0 1 5 5v7a5 5 0 0 1-5 5h-4" />
                <path d="M13 34c5 4 8-3 13 0s8 4 12 1 5-2 7-1" />
                <path d="M19 26v-7h8v7M30 26v-9l8 3v6" />
              </svg>
              <h3 className="cab-sous-titre-2">Chocolat</h3>
            </li>
            <li className="cab-ligne">
              <svg aria-hidden="true" fill="none" height="64" stroke="#242422" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 64 64" width="64">
                <path d="M32 18c-5-5-13-6-23-6v36c10 0 18 1 23 6 5-5 13-6 23-6V12c-10 0-18 1-23 6z" />
                <path d="M32 18v36" />
                <path d="M16 21c4 .3 7 1 10 2.500M16 30c4 .3 7 1 10 2.500M48 21c-4 .3-7 1-10 2.500M48 30c-4 .3-7 1-10 2.500" />
              </svg>
              <h3 className="cab-sous-titre-2">Lecture</h3>
            </li>
          </ul>
        </div>
      </section>

      <section id="cadre" className="cab-tarifs-fond">
        <div className="cab-t-cta cab-expertise-bloc">
          <p className="cab-texte-4-2">
            Un cadre confidentiel pour poser les faits, nommer les difficultés et construire des stratégies réalistes.
          </p>
          <p className="cab-texte-5-2">
            L’accompagnement relève d’une démarche éducative et neuroéducative, complémentaire aux suivis médicaux, psychologiques et paramédicaux, sans s’y substituer.
          </p>
        </div>
      </section>

      <section id="pratique" className="cab-fond">
        <div className="cab-p cab-bloc-3">
          <h2 className="cab-titre-2">Informations pratiques</h2>
          <dl className="cab-liste-2">
            <div className="cab-ip cab-bloc-6">
              <dt className="cab-cabinet-terme">Adresse</dt>
              <dd className="cab-detail">
                134 rue Élise Deroche, quartier Koenig
                <br />
                14760 Bretteville-sur-Odon, près de Caen
                <br />
                <a
                  className="cab-m-link cab-lien"
                  href="https://www.google.com/maps/search/?api=1&query=134+rue+%C3%89lise+Deroche+14760+Bretteville-sur-Odon"
                >
                  <span>Voir l’itinéraire</span>
                </a>
              </dd>
            </div>
            <div className="cab-ip cab-bloc-7">
              <dt className="cab-cabinet-terme">Pour qui</dt>
              <dd className="cab-detail">Enfants, adolescents, étudiants, adultes et parents.</dd>
            </div>
            <div className="cab-ip cab-bloc-7">
              <dt className="cab-cabinet-terme"><span className="cab-mot">Rendez-vous</span></dt>
              <dd className="cab-detail">
                {"Le cabinet reçoit uniquement sur "}
                <span className="cab-mot">rendez-vous</span>
                , à réserver en ligne.
                <br />
                <a className="cab-m-link cab-lien" href={RDV}><span>Choisir un créneau</span></a>
              </dd>
            </div>
            <div className="cab-ip cab-bloc-7">
              <dt className="cab-cabinet-terme">Tarifs</dt>
              <dd className="cab-detail">
                {"Première consultation\u00a0: 95\u00a0€. La suite est définie ensemble, selon les besoins."}
                <br />
                <Link className="cab-m-link cab-lien" href="/jessica-contentin/consultations"><span>Voir les tarifs</span></Link>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section id="contact">
        <div className="cab-ct cab-contact-bloc">
          <div>
            <h2 className="cab-titre-2">Parlons de votre situation</h2>
            <p className="cab-contact-texte">
              Une première consultation permet de préciser les besoins, les objectifs et la suite.
            </p>
            <a className="cab-b-d cab-menu-lien-2" href={RDV}>Prendre rendez-vous</a>
          </div>
          <div className="cab-ct-i cab-bloc-9">
            <Image
              src="/refonte-jessica/cabinet-bureau.jpg"
              alt="Des formes en bois clair et des fiches blanches sur un bureau"
              width={1122}
              height={898}
              sizes="(max-width: 620px) 100vw, 45vw"
              className="cab-photo-2"
            />
          </div>
        </div>
      </section>
    </Cadre>
  );
}
