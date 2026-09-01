import type { ReactNode } from "react";

export function PageIntro({
  title,
  lead,
  children,
}: {
  title: string;
  lead: string;
  children?: ReactNode;
}) {
  return (
    <>
      <h1 className="page-title">{title}</h1>
      <p className="page-lead">{lead}</p>
      {children}
    </>
  );
}

const JOURNEY_STEPS = [
  {
    num: "01",
    title: "Find",
    body: "Browse listings. Shortlist vendors before you sign anything.",
  },
  {
    num: "02",
    title: "Evaluate",
    body: "Spin up a workspace. Call account information services on Namibian synthetic accounts.",
  },
  {
    num: "03",
    title: "Test under supervision",
    body: "Caps, audit, and breach alerts stay visible on the Deck.",
  },
  {
    num: "04",
    title: "Scale with evidence",
    body: "Scorecards and exit packs. No automatic licence on the way out.",
  },
];

export function JourneyFlow() {
  return (
    <div className="journey-flow" role="img" aria-label="Four-step participant journey">
      {JOURNEY_STEPS.map((step, i) => (
        <div key={step.num} className="journey-step">
          <span className="journey-num">{step.num}</span>
          <strong>{step.title}</strong>
          <p>{step.body}</p>
          {i < JOURNEY_STEPS.length - 1 ? (
            <span className="journey-connector" aria-hidden="true" />
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function ProcessPlatformSplit() {
  return (
    <div className="split-diagram" role="img" aria-label="Process versus platform">
      <div className="split-col split-col-muted">
        <p className="split-label">What supervisors have</p>
        <ul>
          <li>Guidance notes and frameworks</li>
          <li>Case officers and memoranda of understanding</li>
          <li>Admission lists and exit reports</li>
        </ul>
      </div>
      <div className="split-bridge" aria-hidden="true">
        <span />
      </div>
      <div className="split-col split-col-accent">
        <p className="split-label">What Buffr ships</p>
        <ul>
          <li>Synthetic Namibian bank packs</li>
          <li>Mock account servicers and open-banking application programming interfaces</li>
          <li>Observation Deck and workspaces</li>
        </ul>
      </div>
    </div>
  );
}

export function SupervisorPlatformMap() {
  return (
    <div className="supervisor-map" role="img" aria-label="Three supervisors on one platform">
      <div className="supervisor-ring">
        <div className="supervisor-node">Bank of Namibia</div>
        <div className="supervisor-node">NAMFISA</div>
        <div className="supervisor-node">Communications Regulatory Authority</div>
      </div>
      <div className="platform-core">
        <span className="platform-core-label">Shared platform</span>
        <span className="platform-core-sub">Independent decisions per supervisor row</span>
      </div>
    </div>
  );
}

const VENUE_ROOMS = [
  {
    area: "lobby",
    name: "Independence Avenue",
    sub: "Lobby, registration, welcome desk",
    avatars: 3,
  },
  {
    area: "common",
    name: "Etosha Pan",
    sub: "Common area, gallery walls, demos",
    avatars: 4,
  },
  {
    area: "stage",
    name: "Dune 45",
    sub: "Stage: briefings, pitches",
    avatars: 2,
  },
  {
    area: "judges",
    name: "Brandberg",
    sub: "Judges' chamber, scoped token",
    avatars: 1,
    restricted: true,
  },
  {
    area: "mentor",
    name: "Welwitschia",
    sub: "Mentor office hours",
    avatars: 1,
  },
  {
    area: "sponsor",
    name: "Trans-Kalahari",
    sub: "Sponsor booths",
    avatars: 2,
  },
  {
    area: "teams",
    name: "Team rooms",
    sub: "Private, locked to each team's members",
    avatars: 5,
  },
];

export function VenueMap() {
  return (
    <div className="venue-map" role="img" aria-label="Buffr HQ tiled venue: Independence Avenue lobby, Etosha Pan common area, Dune 45 stage, Brandberg judges' chamber, Welwitschia mentor office, Trans-Kalahari sponsor booths, and team rooms">
      {VENUE_ROOMS.map((room) => (
        <div
          key={room.area}
          className={
            room.restricted ? "venue-room venue-room-restricted" : "venue-room"
          }
          style={{ gridArea: room.area }}
        >
          <span className="venue-room-label">{room.name}</span>
          <span className="venue-room-sub">{room.sub}</span>
          <span className="venue-avatars" aria-hidden="true">
            {Array.from({ length: Math.min(room.avatars, 4) }).map((_, i) => (
              <span key={i} className="venue-avatar-dot" />
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ProductLayersSchematic() {
  const layers = [
    {
      label: "Consent and authorisation",
      items: ["Customer consent", "Token exchange"],
    },
    {
      label: "Open banking",
      items: [
        "Account information",
        "Confirmation of funds",
        "Confirmation of payee",
        "Payment initiation",
      ],
    },
    {
      label: "National Payment System rails",
      items: ["Namclear", "Settlement", "Instant payments", "Card", "Electronic money"],
    },
    {
      label: "Data layer",
      items: ["Synthetic catalog", "Bank simulator"],
    },
  ];
  return (
    <div className="stack-schematic" role="img" aria-label="Product layers">
      {layers.map((layer) => (
        <div key={layer.label} className="stack-layer">
          <span className="stack-layer-label">{layer.label}</span>
          <div className="stack-codes">
            {layer.items.map((item) => (
              <span key={item} className="stack-chip">
                {item}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** @deprecated Use ProductLayersSchematic — kept for import stability */
export function ApiStackSchematic() {
  return <ProductLayersSchematic />;
}

export function WorkspaceSchematic() {
  return (
    <div className="workspace-schematic" role="img" aria-label="Workspace isolation">
      <div className="ws-bank">Host bank</div>
      <div className="ws-arrow" aria-hidden="true" />
      <div className="ws-box">
        <span>Isolated workspace</span>
        <small>Synthetic Namibian packs</small>
      </div>
      <div className="ws-arrow" aria-hidden="true" />
      <div className="ws-fintech">Fintech or third party provider</div>
      <div className="ws-deck">Observation Deck watches caps</div>
    </div>
  );
}

export function TrustPills({ items }: { items: string[] }) {
  return (
    <ul className="trust-pills">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export function SectionVisual({ children }: { children: ReactNode }) {
  return <div className="section-visual">{children}</div>;
}

export function SplitSection({
  title,
  kicker,
  body,
  visual,
  children,
}: {
  title: string;
  kicker?: string;
  body: ReactNode;
  visual?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="section-block split-section">
      <div className="split-section-copy">
        <h2>{title}</h2>
        {kicker ? <p className="section-kicker">{kicker}</p> : null}
        <div className="section-body">{body}</div>
        {children}
      </div>
      {visual ? <SectionVisual>{visual}</SectionVisual> : null}
    </section>
  );
}
