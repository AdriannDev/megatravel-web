export function isGa4MeasurementId(value: string): boolean {
  return /^G-[A-Z0-9]{10}$/.test(value);
}

/** Call on the server with the host eligibility resolved by the public origin policy. */
export function getPublicAnalyticsConfig(eligiblePublicHost: boolean): string | null {
  if (!eligiblePublicHost || process.env.ANALYTICS_PROVIDER !== "ga4") return null;
  const measurementId = process.env.ANALYTICS_SITE_ID?.trim() ?? "";
  return isGa4MeasurementId(measurementId) ? measurementId : null;
}
