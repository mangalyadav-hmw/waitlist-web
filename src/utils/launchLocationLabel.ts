/** Display-only label for the countdown (launch still uses API `launchTimezone` / IANA elsewhere). */
export const LAUNCH_LOCATION_LABEL = 'Ahmedabad, India';

export function formatLaunchLocationLabel(_timezone?: string): string {
  return LAUNCH_LOCATION_LABEL;
}