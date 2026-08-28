/** Platform operator org — same default as @buffrsandbox/db PLATFORM_OPERATOR_ORG_ID.
 *  Web cannot import @buffrsandbox/db (would pull pg into the Next client bundle). */
export const PLATFORM_OPERATOR_ORG_ID =
  process.env.NEXT_PUBLIC_PLATFORM_OPERATOR_ORG_ID ||
  "a0000000-0000-4000-8000-000000000001";
