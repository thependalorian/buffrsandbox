export const HOSTS = {
  marketing: "https://buffrsandbox.com",
  app: "https://app.buffrsandbox.com",
  api: "https://api.buffrsandbox.com",
  ais: "https://ais.buffrsandbox.com",
  data: "https://data.buffrsandbox.com",
  docs: "https://docs.buffrsandbox.com",
} as const;

/** Use BUFFR_AIS_URL — never buffr-connect's BUFFR_SANDBOX_URL. */
export const AIS_ENV_VAR = "BUFFR_AIS_URL";
