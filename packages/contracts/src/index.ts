export const HOSTS = {
  marketing: "https://sandbox.buffr.ai",
  app: "https://app.sandbox.buffr.ai",
  api: "https://api.sandbox.buffr.ai",
  ais: "https://ais.sandbox.buffr.ai",
  data: "https://data.sandbox.buffr.ai",
  docs: "https://docs.sandbox.buffr.ai",
} as const;

/** Use BUFFR_AIS_URL — never buffr-connect's BUFFR_SANDBOX_URL. */
export const AIS_ENV_VAR = "BUFFR_AIS_URL";
