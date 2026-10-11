import { T } from "@/i18n/LanguageProvider";
import Link from "next/link";
export default function Home() {
  return (
    <main className="sr-landing">
      <nav>
        <Link href="/">
          SheRISE<span>.</span>
        </Link>
        <div>
          <Link href="/login">{<T text="Participant sign in" />}</Link>
          <Link href="/admin/login">{<T text="Staff & partners" />}</Link>
        </div>
      </nav>
      <section className="sr-landing-hero">
        <p className="sr-label">
          {<T text="Skills · Community · Opportunity" />}
        </p>
        <h1>
          {<T text="Every woman deserves" />}
          <br />
          <em>{<T text="her next chapter." />}</em>
        </h1>
        <p>
          {
            <T text="Practical training, supportive communities and partnerships that help women build lasting livelihoods." />
          }
        </p>
        <div className="sr-programme-actions">
          <Link href="/refer">{<T text="Make a referral" />}</Link>
          <Link href="/community">
            {<T text="Share your community’s voice" />}
          </Link>
        </div>
      </section>
      <section className="sr-landing-steps">
        <h2>
          {<T text="A supported journey, from introduction to independence." />}
        </h2>
        <div className="sr-programme-grid">
          {[
            [
              "01",
              "Refer",
              "Introduce yourself or someone who could benefit, with their permission.",
            ],
            [
              "02",
              "Meet the team",
              "Our team screens referrals, discusses goals and confirms programme eligibility.",
            ],
            [
              "03",
              "Learn and grow",
              "Participants work with trainers, complete practical exercises and receive feedback.",
            ],
            [
              "04",
              "Build what comes next",
              "Sponsorship is offered with participant consent. Graduation follows a trainer assessment and administrator review.",
            ],
          ].map(([n, title, body]) => (
            <article key={n}>
              <span>{n}</span>
              <h3>
                <T text={title} />
              </h3>
              <p>
                <T text={body} />
              </p>
            </article>
          ))}
        </div>
      </section>
      <section className="sr-landing-community">
        <h2>{<T text="Your experience shapes our work." />}</h2>
        <p>
          {
            <T text="Help us understand acceptance, barriers and opportunities in your community. Participants can also share their experiences from their programme portal." />
          }
        </p>
        <Link href="/community">
          {<T text="Complete the community survey" />}
        </Link>
      </section>
      <footer>
        {<T text="SheRISE · Skills and opportunity, with dignity." />}
      </footer>
    </main>
  );
}
