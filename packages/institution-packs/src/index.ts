export const INSTITUTION_PACKS = [
  {
    code: "FNB",
    name: "First National Bank Namibia",
    pack_slug: "fnb-na",
    is_postal_bank: false,
  },
  {
    code: "SB",
    name: "Standard Bank Namibia",
    pack_slug: "standard-bank-na",
    is_postal_bank: false,
  },
  {
    code: "BW",
    name: "Bank Windhoek",
    pack_slug: "bank-windhoek",
    is_postal_bank: false,
  },
  {
    code: "NED",
    name: "Nedbank Namibia",
    pack_slug: "nedbank-na",
    is_postal_bank: false,
  },
  {
    code: "NAMPOST",
    name: "NamPost (postal bank)",
    pack_slug: "nampost-bank",
    is_postal_bank: true,
  },
] as const;
