import Image from "next/image";
import Link from "next/link";
import Cadre from "./Cadre";
import { RDV } from "./config";

export default function Methode() {
  return (
    <Cadre>
      <section className="h jc-accueil-fond">
        <div className="h-p jc-accueil-bloc">
          <Image
            src="https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/jessica%20contentin/06_Lunettes_et_carnet.png"
            alt="Des lunettes sur un livre blanc et un stylo plume"
            width={1360}
            height={738}
            sizes="(max-width: 620px) 100vw, 56vw"
            className="jc-accueil-photo jc-me-hero-photo"
            priority
          />
        </div>
        <div className="h-d jc-accueil-bloc-2">
          <p className="jc-accueil-texte">Méthode</p>
          <h1 className="jc-me-hero-titre">Une approche fondée sur les neurosciences pour comprendre avant d’agir</h1>
          <p className="jc-me-hero-texte">
            Chaque personne apprend, réfléchit et s’adapte différemment. Mon approche consiste à analyser votre fonctionnement cognitif, émotionnel et comportemental afin de construire des stratégies personnalisées, scientifiquement fondées et applicables au quotidien.
          </p>
          <p className="jc-me-hero-texte">
            Mon objectif n’est pas de multiplier les conseils, mais de vous donner les outils pour devenir progressivement autonome dans vos apprentissages, votre organisation et votre gestion des difficultés.
          </p>
          <div className="h-b jc-accueil-bloc-3">
            <a className="b-l jc-accueil-lien" href={RDV}>Prendre rendez-vous</a>
          </div>
        </div>
      </section>

      <section>
        <div className="p jc-cabinet-bloc">
          <div>
            <h2 className="jc-cabinet-titre">Ma vision de la neuroéducation</h2>
            <p className="jc-cabinet-texte">Comprendre le fonctionnement pour mieux accompagner</p>
          </div>
          <div>
            <p className="jc-me-vision-texte">
              La neuroéducation repose sur une idée simple : apprendre efficacement nécessite d’abord de comprendre comment chacun fonctionne.
            </p>
            <p className="jc-me-vision-texte">
              Cette compréhension permet d’identifier les ressources, les besoins et les particularités du fonctionnement cognitif, attentionnel et émotionnel.
            </p>
            <p className="jc-me-vision-texte">
              C’est à partir de cette analyse que les stratégies peuvent être individualisées, mises en œuvre, puis ajustées dans la durée.
            </p>
          </div>
        </div>
      </section>

      <section className="jc-expertise-fond">
        <div className="jc-expertise-bloc">
          <h2 className="jc-consultations-titre">Les trois piliers de ma méthode</h2>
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
        </div>
      </section>

      <section>
        <div className="p jc-cabinet-bloc">
          <div>
            <h2 className="jc-cabinet-titre">Comment se déroule un accompagnement</h2>
            <p className="jc-cabinet-texte">Une démarche progressive, personnalisée et concrète.</p>
          </div>
          <ol className="jc-me-deroule-liste">
            <li className="jc-me-etape">
              <p className="jc-me-num" aria-hidden="true">1</p>
              <h3 className="jc-me-etape-titre">Comprendre votre fonctionnement</h3>
            </li>
            <li className="jc-me-etape">
              <p className="jc-me-num" aria-hidden="true">2</p>
              <h3 className="jc-me-etape-titre">Construire des stratégies adaptées</h3>
            </li>
            <li className="jc-me-etape">
              <p className="jc-me-num" aria-hidden="true">3</p>
              <h3 className="jc-me-etape-titre">Expérimenter au quotidien</h3>
            </li>
            <li className="jc-me-etape">
              <p className="jc-me-num" aria-hidden="true">4</p>
              <h3 className="jc-me-etape-titre">Ajuster et consolider</h3>
            </li>
          </ol>
        </div>
        <div className="jc-expertise-bloc jc-me-citation-cadre">
          <p className="jc-me-citation">
            L’objectif n’est pas de créer une dépendance à l’accompagnement, mais de vous transmettre des méthodes durables que vous pourrez mobiliser de façon autonome.
          </p>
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
            <h2 className="jc-chacun-titre">Présentiel & outils numériques</h2>
            <p className="jc-nevo-texte">
              Le travail ne s’arrête pas à la fin d’un rendez-vous. Entre deux séances, Nevo prolonge l’accompagnement avec des ressources personnalisées, des exercices et des outils numériques pour consolider les stratégies mises en place.
            </p>
            <Link className="b-l jc-accueil-lien" href="/ressources/application-neuro-adaptee">Découvrir Nevo</Link>
          </div>
        </div>
      </section>

      <section id="contact">
        <div className="ct jc-contact-bloc">
          <div>
            <h2 className="jc-contact-titre">Un accompagnement pour gagner en autonomie</h2>
            <p className="jc-contact-texte">
              Comprendre son fonctionnement, expérimenter des stratégies concrètes et consolider les acquis — en cabinet et entre les séances.
            </p>
            <a className="b-l jc-accueil-lien" href={RDV}>Prendre rendez-vous</a>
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
              aria-label="Des lunettes posées sur un livre, sur un bureau"
            />
          </div>
        </div>
      </section>
    </Cadre>
  );
}
