import Link from "next/link";
import { AppPreferences } from "@/components/AppPreferences";

const surface = process.env.NEXT_PUBLIC_APP_SURFACE;
const participantBase = process.env.NEXT_PUBLIC_PARTICIPANT_PORTAL_URL?.replace(/\/$/, "");
const staffBase = process.env.NEXT_PUBLIC_STAFF_PORTAL_URL?.replace(/\/$/, "");

const portals = [
  { number: "01", title: "Participants", description: "Continue your learning, connect with your community, and track your progress.", href: surface === "admin" ? `${participantBase || "https://sherise.com"}/login` : "/login", action: "Enter participant portal" },
  { number: "02", title: "Trainers", description: "Guide learning, share feedback, and support each participant's next step.", href: surface === "participant" ? `${staffBase || "https://sherise-admin.com"}/trainer/login` : "/trainer/login", action: "Enter trainer portal" },
  { number: "03", title: "Staff & partners", description: "Coordinate referrals, programme delivery, and participant support.", href: surface === "participant" ? `${staffBase || "https://sherise-admin.com"}/admin/login` : "/admin/login", action: "Enter staff portal" },
];

export default function Home() {
  return (
    <main className="sr-home">
      <header className="sr-home-header">
        <Link className="sr-home-brand" href="/" aria-label="SheRISE home">She<span>RISE</span><b>.</b></Link>
        <nav aria-label="Main navigation"><a href="#about">About the programme</a><a href="#pathway">Our approach</a><a href="#portals">Portals</a></nav>
        <div className="sr-home-header-actions">
          <AppPreferences compact />
          <Link className="sr-home-header-cta" href="/refer">Make a referral <span aria-hidden="true">↗</span></Link>
        </div>
      </header>
      <section className="sr-home-hero" aria-labelledby="hero-title">
        <div className="sr-home-hero-content">
          <p className="sr-home-eyebrow"><span /> Reintegration · Innovation · Skills · Entrepreneurship</p>
          <h1 id="hero-title">A place to rise.<br /><em>A path forward.</em></h1>
          <p className="sr-home-intro">SheRISE brings healing, practical skills, and opportunity together for women rebuilding their lives and livelihoods.</p>
          <div className="sr-home-hero-actions"><a className="sr-home-button sr-home-button-light" href="#portals">Find your portal <span aria-hidden="true">↗</span></a><Link className="sr-home-text-link" href="/refer">Refer someone <span aria-hidden="true">→</span></Link></div>
        </div>
        <div className="sr-home-hero-art" aria-hidden="true"><div className="sr-home-orbit sr-home-orbit-one" /><div className="sr-home-orbit sr-home-orbit-two" /><span>RISE</span><i>Room to grow.<br />Support to go further.</i></div>
        <div className="sr-home-hero-foot"><span>Built for women. Rooted in community.</span><span>Explore the programme ↓</span></div>
      </section>
      <section className="sr-home-about" id="about"><div><p className="sr-home-section-label">THE PROGRAMME / 01</p><h2>Opportunity begins<br />with <em>belonging.</em></h2></div><div className="sr-home-about-copy"><p>For women leaving correctional or rehabilitation settings, and for women facing economic exclusion, the next chapter can be difficult to begin alone.</p><p>SheRISE connects trauma-informed support with market-relevant learning, mentorship, enterprise development, and community engagement.</p><Link href="/community">Share your community’s voice <span aria-hidden="true">↗</span></Link></div></section>
      <section className="sr-home-pathway" id="pathway"><div className="sr-home-section-heading"><p className="sr-home-section-label">OUR APPROACH / 02</p><h2>Support for every step forward.</h2><p>A connected journey from wellbeing to economic independence.</p></div><div className="sr-home-pathway-grid"><article><span>01 / HEAL</span><h3>Find your footing</h3><p>Healing circles, peer connection, and guided reflection create space for confidence and wellbeing.</p></article><article><span>02 / LEARN</span><h3>Build practical skills</h3><p>Digital, creative, and enterprise training connects learning to real opportunities.</p></article><article><span>03 / GROW</span><h3>Shape what comes next</h3><p>Mentorship, cooperative enterprise, and market links help turn skills into livelihoods.</p></article></div></section>
      <section className="sr-home-portals" id="portals"><div className="sr-home-section-heading"><p className="sr-home-section-label">YOUR SPACE / 03</p><h2>Where would you like to go?</h2><p>Choose the space that matches your role.</p></div><div className="sr-home-portal-grid">{portals.map((portal) => <Link href={portal.href} className="sr-home-portal" key={portal.number}><span>{portal.number} / PORTAL</span><h3>{portal.title}</h3><p>{portal.description}</p><strong>{portal.action} <span aria-hidden="true">↗</span></strong></Link>)}</div></section>
      <footer className="sr-home-footer"><div><span className="sr-home-brand">She<span>RISE</span><b>.</b></span><p>Reintegration, innovation, skills and entrepreneurship.</p></div><div><Link href="/refer">Make a referral</Link><Link href="/community">Community survey</Link></div><small>© {new Date().getFullYear()} SheRISE · Blue Sapphire Hub Foundation</small></footer>
    </main>
  );
}
