/** Organisation marks for marketing. Not an endorsement claim. */

export type LogoItem = {
  id: string;
  label: string;
  src: string;
  width: number;
  height: number;
};

const supervisors: LogoItem[] = [
  { id: "bon", label: "Bank of Namibia", src: "/logos/bon.png", width: 1419, height: 694 },
  { id: "namfisa", label: "NAMFISA", src: "/logos/namfisa.png", width: 1011, height: 419 },
  { id: "cran", label: "CRAN", src: "/logos/cran.png", width: 1000, height: 232 },
];

const rails: LogoItem[] = [
  { id: "namclear", label: "NamClear", src: "/logos/namclear.png", width: 660, height: 171 },
  { id: "ipn", label: "Instant Payments Namibia", src: "/logos/ipn.png", width: 3116, height: 1382 },
  { id: "niss", label: "NISS", src: "/logos/niss.png", width: 529, height: 480 },
  { id: "nampost", label: "NamPost", src: "/logos/nampost.png", width: 220, height: 100 },
  { id: "bipa", label: "BIPA", src: "/logos/bipa.png", width: 900, height: 293 },
  { id: "namra", label: "NamRA", src: "/logos/namra.svg", width: 369, height: 160 },
  { id: "nsa", label: "Namibia Statistics Agency", src: "/logos/nsa.svg", width: 400, height: 160 },
];

/** Product surface mark (not an organisation). Matched on titles only. */
const OBSERVATION_DECK: LogoItem = {
  id: "observation-deck",
  label: "Observation Deck",
  src: "/logos/observation-deck.png",
  width: 340,
  height: 355,
};

const banks: LogoItem[] = [
  { id: "bank-windhoek", label: "Bank Windhoek", src: "/logos/bank-windhoek.png", width: 82, height: 82 },
  { id: "fnb", label: "FNB Namibia", src: "/logos/fnb.svg", width: 200, height: 80 },
  { id: "standardbank", label: "Standard Bank Namibia", src: "/logos/standardbank.png", width: 293, height: 340 },
  { id: "nedbank", label: "Nedbank Namibia", src: "/logos/nedbank.svg", width: 32, height: 32 },
];

const research: LogoItem[] = [
  { id: "fca", label: "Financial Conduct Authority", src: "/logos/fca.svg", width: 200, height: 48 },
  { id: "mas", label: "Monetary Authority of Singapore", src: "/logos/mas.svg", width: 200, height: 48 },
  { id: "asic", label: "ASIC", src: "/logos/asic.svg", width: 200, height: 80 },
  { id: "adgm", label: "Abu Dhabi Global Market", src: "/logos/adgm.png", width: 615, height: 162 },
  { id: "hkma", label: "Hong Kong Monetary Authority", src: "/logos/hkma-mark.png", width: 505, height: 505 },
  { id: "nayaone", label: "NayaOne", src: "/logos/nayaone.png", width: 200, height: 80 },
  { id: "emtech", label: "EMTECH", src: "/logos/emtech.svg", width: 200, height: 48 },
];

/** The national coat of arms stands for the ministries, which publish no separate mark here. Background removed from the owner's supplied image. */
const COAT_OF_ARMS = { src: "/logos/namibia-coat-of-arms.png", width: 669, height: 736 } as const;
const ministries: LogoItem[] = [
  { id: "mict", label: "Ministry of Information and Communication Technology", ...COAT_OF_ARMS },
  { id: "mohss", label: "Ministry of Health and Social Services", ...COAT_OF_ARMS },
];

/**
 * Match only the visible title/label — never body copy.
 * Avoid stand-ins (e.g. BoN for NISS) and avoid matching "Cleared" via a note that mentions Namclear.
 */
const titleMatchers: { test: RegExp; logo: LogoItem }[] = [
  { test: /^namclear\b/i, logo: rails[0] },
  { test: /^(ips|ipn)\b/i, logo: rails[1] },
  { test: /^niss\b/i, logo: rails[2] },
  { test: /^nampost\b/i, logo: rails[3] },
  { test: /^bipa\b/i, logo: rails[4] },
  { test: /^namra\b/i, logo: rails[5] },
  { test: /^(nsa|namibia statistics)\b/i, logo: rails[6] },
  { test: /^observation deck\b/i, logo: OBSERVATION_DECK },
  { test: /^bank of namibia\b/i, logo: supervisors[0] },
  { test: /^namfisa\b/i, logo: supervisors[1] },
  { test: /^cran\b/i, logo: supervisors[2] },
  { test: /^bank windhoek\b/i, logo: banks[0] },
  { test: /^fnb\b/i, logo: banks[1] },
  { test: /^standard bank\b/i, logo: banks[2] },
  { test: /^nedbank\b/i, logo: banks[3] },
  { test: /^fca\b/i, logo: research[0] },
  { test: /^mas\b/i, logo: research[1] },
  { test: /^asic\b/i, logo: research[2] },
  { test: /^adgm\b/i, logo: research[3] },
  { test: /^hkma\b/i, logo: research[4] },
  { test: /^nayaone\b/i, logo: research[5] },
  { test: /^emtech\b/i, logo: research[6] },
  { test: /^(mict\b|ministry of information|ministry responsible for ict)/i, logo: ministries[0] },
  { test: /^(mohss\b|ministry of health)/i, logo: ministries[1] },
];

export function logoForLabel(label: string): LogoItem | null {
  const head = label.trim();
  for (const { test, logo } of titleMatchers) {
    if (test.test(head)) return logo;
  }
  return null;
}
