// @oagen-ignore-file
// Older Radar payloads can still include domain_sign_up_rate_limit.
export const RadarStandaloneResponseControl = {
  BotDetection: 'bot_detection',
  BruteForceAttack: 'brute_force_attack',
  DomainSignUpRateLimit: 'domain_sign_up_rate_limit',
  ImpossibleTravel: 'impossible_travel',
  RepeatSignUp: 'repeat_sign_up',
  StaleAccount: 'stale_account',
  UnrecognizedDevice: 'unrecognized_device',
  Restriction: 'restriction',
} as const;

export type RadarStandaloneResponseControl =
  (typeof RadarStandaloneResponseControl)[keyof typeof RadarStandaloneResponseControl];
