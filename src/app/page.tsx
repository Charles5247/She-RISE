import Link from "next/link";
export default function Home() {
  return (
    <main className="sr-landing">
      <nav>
        <Link href="/">
          SheRISE<span>.</span>
        </Link>
        <div>
          <Link href="/login">Participant sign in</Link>
          <Link href="/admin/login">Staff & partners</Link>
        </div>
      </nav>
      <section className="sr-landing-hero">
        <p className="sr-label">Skills · Community · Opportunity</p>
        <h1>
          Every woman deserves
          <br />
          <em>her next chapter.</em>
        </h1>
        <p>
          Practical training, supportive communities and partnerships that help
          women build lasting livelihoods.
        </p>
        <div className="sr-programme-actions">
          <Link href="/refer">Make a referral ?</Link>
          <Link href="/community">Share your community’s voice</Link>
        </div>
      </section>
      <section className="sr-landing-steps">
        <h2>A supported journey, from introduction to independence.</h2>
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
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="sr-landing-community">
        <h2>Your experience shapes our work.</h2>
        <p>
          Help us understand acceptance, barriers and opportunities in your
          community. Participants can also share their experiences from their
          programme portal.
        </p>
        <Link href="/community">Complete the community survey ?</Link>
      </section>
      <footer>SheRISE · Skills and opportunity, with dignity.</footer>
    </main>
  );
}
