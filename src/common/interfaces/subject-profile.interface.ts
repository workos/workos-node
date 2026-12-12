/**
 * Classifies the subject of an environment-signed access token, per the
 * `sub_profile` claim. User access tokens carry `user` or omit the claim;
 * delegated and autonomous agent tokens carry `ai_agent`.
 */
export type SubjectProfile = 'user' | 'ai_agent';
