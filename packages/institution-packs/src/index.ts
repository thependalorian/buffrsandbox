import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Fidelity tags used by the landscapes and the digital bank guide (docs/institutions/CREATING_A_DIGITAL_BANK.md). */
export const FIDELITY_TAGS = ['Live', 'Seeded', 'Documented-gap'] as const;
export type FidelityTag = (typeof FIDELITY_TAGS)[number];

/**
 * A mapped BA line that has no seed and no simulator path. It is a label, never a balance product:
 * `seed_policy` records why no synthetic account exists for it.
 */
export type DocumentedGap = {
  code: string;
  label: string;
  /** BA pack file under docs/institutions/<ba_dir>/bian/ that carries the lines. */
  ba_file: string;
  /** Case-insensitive text the BA file must contain, proving the line is mapped. */
  ba_keyword: string;
  tag: 'Documented-gap';
  seed_policy: 'NO_BALANCE_PRODUCT' | 'NOT_SEEDED_NO_CREDIT_LICENCE';
  /** National-simulation scenario that exercises the nearest Live rail while the gap stays open. */
  scenario_id: string;
};

export type InstitutionPack = {
  code: string;
  name: string;
  pack_slug: string;
  institution_type: 'BANK' | 'POSTAL_BANK';
  /** Folder under docs/institutions holding the nine BA files. */
  ba_dir: string;
  landscape: string;
  /** Channels mapped from the BA channels file; every one is Documented-gap (no app UI is simulated). */
  channels: readonly string[];
  documented_gaps: readonly DocumentedGap[];
};

const gap = (code: string, label: string, ba_file: string, ba_keyword: string, scenario_id: string, seed_policy: DocumentedGap['seed_policy'] = 'NO_BALANCE_PRODUCT'): DocumentedGap => ({ code, label, ba_file, ba_keyword, tag: 'Documented-gap', seed_policy, scenario_id });

/** The reference institutions: for each its code, name, type, channels and the documented gaps against its service landscape. */
export const INSTITUTION_PACKS: readonly InstitutionPack[] = [
  {
    code: 'FNB', name: 'First National Bank Namibia', pack_slug: 'fnb-na', institution_type: 'BANK',
    ba_dir: 'fnb-namibia', landscape: 'FNB_NAMIBIA_SERVICE_LANDSCAPE.md',
    channels: ['BRANCH', 'MOBILE_APP', 'EWALLET'],
    documented_gaps: [gap('FNB-SS-02', 'eWallet / digital wallet', 'ba_channels.md', 'ewallet', 'FNB-CHANNEL-EWALLET')],
  },
  {
    code: 'SB', name: 'Standard Bank Namibia', pack_slug: 'standard-bank-na', institution_type: 'BANK',
    ba_dir: 'standard-bank-namibia', landscape: 'STANDARD_BANK_NAMIBIA_SERVICE_LANDSCAPE.md',
    channels: ['BRANCH', 'DIGITAL_BANKING', 'PAYPULSE'],
    documented_gaps: [gap('SB-SS-02', 'PayPulse / digital wallet', 'ba_channels.md', 'paypulse', 'SB-CHANNEL-PAYPULSE')],
  },
  {
    code: 'BW', name: 'Bank Windhoek', pack_slug: 'bank-windhoek', institution_type: 'BANK',
    ba_dir: 'bank-windhoek', landscape: 'BANK_WINDHOEK_SERVICE_LANDSCAPE.md',
    channels: ['BRANCH', 'EASYWALLET'],
    documented_gaps: [
      gap('BW-SS-01', 'EasyWallet', 'ba_channels.md', 'easywallet', 'BW-CHANNEL-EASYWALLET'),
      gap('BW-SS-02', 'Agri Current / Agri-Selekt', 'ba_products.md', 'agri', 'BW-PRODUCT-AGRI'),
    ],
  },
  {
    code: 'NED', name: 'Nedbank Namibia', pack_slug: 'nedbank-na', institution_type: 'BANK',
    ba_dir: 'nedbank-namibia', landscape: 'NEDBANK_NAMIBIA_SERVICE_LANDSCAPE.md',
    channels: ['BRANCH', 'MOBIMONEY'],
    documented_gaps: [
      gap('NED-SS-01', 'MobiMoney', 'ba_channels.md', 'mobimoney', 'NED-CHANNEL-MOBIMONEY'),
      gap('NED-SS-03', 'Agric Banking Bundle', 'ba_products.md', 'agric banking bundle', 'NED-PRODUCT-AGRIC'),
    ],
  },
  {
    code: 'NAMPOST', name: 'NamPost (postal bank)', pack_slug: 'nampost-bank', institution_type: 'POSTAL_BANK',
    ba_dir: 'nampost', landscape: 'NAMPOST_SERVICE_LANDSCAPE.md',
    channels: ['POST_OFFICE', 'MOBILE_TEAM'],
    documented_gaps: [
      gap('NAMPOST-DT-03', 'Digital Grant Account', 'ba_products.md', 'grant', 'NAMPOST-PRODUCT-GRANT'),
      gap('NAMPOST-FS-08', 'PostFin lending', 'ba_products.md', 'postfin', 'NAMPOST-PRODUCT-POSTFIN', 'NOT_SEEDED_NO_CREDIT_LICENCE'),
    ],
  },
];

/**
 * Text of one BIAN pack file. The pack folders are owned by this package, so services read them here
 * (never by a path of their own). `ba_dir` must be a registered pack and `ba_file` a plain file name.
 */
export function readBianFile(ba_dir: string, ba_file: string): string {
  if (!INSTITUTION_PACKS.some((p) => p.ba_dir === ba_dir) || !/^[a-z0-9_]+\.md$/.test(ba_file)) throw new Error('unknown_institution_pack_file');
  const root = process.env.INSTITUTION_PACKS_ROOT || join(__dirname, '../../../docs/institutions');
  return readFileSync(join(root, ba_dir, 'bian', ba_file), 'utf8');
}
