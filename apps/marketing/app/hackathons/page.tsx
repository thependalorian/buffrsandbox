import type { Metadata } from "next";
import Link from "next/link";
import {
  PageIntro,
  SplitSection,
  VenueMap,
} from "../../components/marketing/visuals";
import { APP_URL } from "../../lib/urls";

export const metadata: Metadata = { title: "Buffr HQ" };

const FAQS = [
  {
    q: "Who can host an event on Buffr HQ?",
    a: "Any host bank, fintech, vendor, or independent organiser. You set the theme, dates, judging criteria, prize structure, and eligibility rules. Buffr HQ doesn't dictate any of it.",
  },
  {
    q: "Is Buffr HQ only for fintech hackathons?",
    a: "No. Nothing about the platform requires a fintech theme. Host a payments hackathon, a climate hackathon, an internal company hack week, whatever your organisation wants to run.",
  },
  {
    q: "How is this different from a Devpost-style form-and-leaderboard hackathon?",
    a: "Devpost is a submission gallery: a form, a deadline, a judging dashboard. Buffr HQ adds a real venue underneath that pipeline, tiled rooms, avatar presence, proximity video and voice, and interactive objects, so an online hackathon feels like people showed up somewhere instead of just filing paperwork.",
  },
  {
    q: "How is the venue different from Gather.town?",
    a: "Same idea (a tiled space, avatars, proximity presence) built specifically around the hackathon lifecycle instead of a general-purpose office: registration and team formation, a submission pipeline, multi-round judging with a conflict-of-interest guard, and a coverage-grid gamification layer, all in one platform rather than bolted together from separate tools.",
  },
  {
    q: "What does hosting actually involve?",
    a: "Create an event, set your judging criteria and prize structure, open registration. Buffr HQ runs the team formation, submission pipeline, venue, and judging workflow for you.",
  },
  {
    q: "What happens to a team's data after the event ends?",
    a: "Submissions, scorecards, and outcomes stay in the event's own record. Buffr HQ doesn't share them with any other Buffr product unless a host explicitly flags a team as eligible for something else, which is a separate, deliberate action, never automatic.",
  },
];

export default function HackathonsPage() {
  return (
    <main className="page">
      <PageIntro
        title="Buffr HQ"
        lead="A real venue, not a submission form. Buffr HQ runs the registration, team formation, submission pipeline, and judging for any hackathon, in a tiled virtual space where people actually see and talk to each other."
      >
        <div className="hero-cta">
          <a className="btn btn-primary" href={`${APP_URL}/hackathons`}>
            Open Buffr HQ
          </a>
          <Link className="btn btn-ghost" href="/sandbox">
            Sandbox hub
          </Link>
        </div>
      </PageIntro>

      <img
        className="section-screenshot"
        src="/screenshots/hq-event-detail.png"
        alt="A live Buffr HQ event page showing the schedule, prizes, sponsors, and the Register, Team Dashboard, Judge Portal, and Enter Buffr HQ actions"
        width={1440}
        height={972}
        style={{ marginTop: "2rem" }}
      />

      <div className="section-block">
        <h2>What Buffr HQ is</h2>
        <p>
          A hackathon platform: one product covering event setup, registration,
          team formation, submissions, and multi-round judging, plus a spatial
          venue underneath it. Buffr HQ is its own platform, not a feature of
          another product. Any host bank, fintech, vendor, or independent
          organiser can stand up an event and run it their own way. The host
          decides the theme, judging criteria, prize structure, and
          eligibility rules. Buffr HQ&apos;s job is the venue, the pipeline,
          and the judging workflow underneath it.
        </p>
        <ul className="prose-list">
          <li>Event setup with a host-defined theme, dates, and eligibility rules</li>
          <li>Registration, team formation, and join-requests</li>
          <li>A draft-validate-submit pipeline with resubmission</li>
          <li>Multi-round judging with a conflict-of-interest guard and anonymous scoring</li>
          <li>A tiled virtual venue with proximity video, voice, and text chat</li>
          <li>Coverage-grid badges tracked automatically as teams complete challenge objectives</li>
        </ul>
      </div>

      <SplitSection
        title="A venue, not a form"
        kicker="Everyone shares one tiled map for the full duration of the event."
        body={
          <ul className="prose-list">
            <li>
              <strong>Independence Avenue.</strong> The lobby. Registration,
              schedule boards, and the welcome desk.
            </li>
            <li>
              <strong>Etosha Pan.</strong> The common area for informal
              conversation, gallery walls, and cross-team demos.
            </li>
            <li>
              <strong>Dune 45.</strong> The stage for opening briefings,
              announcements, and closing pitches.
            </li>
            <li>
              <strong>Brandberg.</strong> The judges&apos; chamber. Access
              gated to judges and organisers by scoped token.
            </li>
            <li>
              <strong>Welwitschia.</strong> The mentor office for booked
              office hours with mentors the host lines up.
            </li>
            <li>
              <strong>Trans-Kalahari.</strong> Sponsor booths.
            </li>
            <li>
              <strong>Team rooms.</strong> Private rooms with a whiteboard,
              locked to each team&apos;s own members.
            </li>
          </ul>
        }
        visual={<VenueMap />}
      />

      <section className="section-block split-section">
        <div className="split-section-copy">
          <h2>Presence, not a leaderboard page</h2>
          <p className="section-kicker">A real team dashboard, not a mockup.</p>
          <p>
            Participants move an avatar between rooms and see who else is
            nearby, with proximity-based video and voice: walk up to someone
            and you&apos;re connected, walk away and you&apos;re not, the same
            way an in-person hallway conversation works. Interactive objects
            (schedule boards, megaphones, gallery walls, whiteboards, mentor
            desks, and sponsor booths) carry their own behaviour rather than
            sitting as static images.
          </p>
          <p>
            Teams earn badges on a coverage grid as they complete the
            host&apos;s own challenge objectives, tracked automatically
            rather than awarded by hand. The screenshot on the right is a
            real team that earned bronze, silver, and gold coverage badges by
            exercising fault scenarios against three of the five reference
            institutions.
          </p>
        </div>
        <img
          className="section-screenshot"
          src="/screenshots/hq-gamification.png"
          alt="A Buffr HQ team dashboard showing earned Fault Coverage Bronze, Silver, and Gold badges and a coverage grid with Bank Windhoek's timeout, maintenance, and rate-limit cells filled in"
          width={1440}
          height={972}
        />
      </section>

      <div className="section-block">
        <h2>Judging, set by the host</h2>
        <p>
          Multi-round judging runs with a conflict-of-interest guard so a
          judge never scores a team they are affiliated with, and judges
          score anonymously against the host organisation&apos;s own
          published criteria. Prize structure, categories, and amounts are
          entirely the host&apos;s call: a single grand prize, a
          multi-category split, a community-choice track, whatever fits the
          event. Buffr HQ tracks outcomes and coverage badges so whichever
          categories a host chooses can be judged on real evidence.
        </p>
      </div>

      <div className="section-block">
        <h2>Questions</h2>
        {FAQS.map((item) => (
          <details key={item.q} className="faq-item">
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>

      <div className="section-block">
        <div className="link-row">
          <a className="btn btn-primary" href={`${APP_URL}/hackathons`}>
            Open Buffr HQ
          </a>
          <Link href="/sandbox">Sandbox hub</Link>
        </div>
      </div>
    </main>
  );
}
