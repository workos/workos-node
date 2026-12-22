import { SubjectProfile } from '../../common/interfaces/subject-profile.interface';

/** The type of agent credential to validate. */
export type AgentCredentialType = 'api_key' | 'access_token';

export interface ValidateAgentApiKeyOptions {
  type: 'api_key';
  /** The opaque API key value to validate. */
  credential: string;
}

export interface ValidateAgentAccessTokenOptions {
  type: 'access_token';
  /** The access token (JWT) to validate. */
  credential: string;
  /**
   * When `true`, additionally calls the WorkOS API to check whether the token
   * has been revoked. When `false` or omitted, the token is only decoded and
   * verified locally against the environment's JWKS — a revoked but
   * not-yet-expired token will still report as valid.
   */
  checkForRevoked?: boolean;
  /**
   * The expected token audience (`aud`). Defaults to the client ID the WorkOS
   * client was initialized with. Pass the resource indicator for
   * resource-scoped tokens, whose audience is the resource rather than the
   * client ID. When `checkForRevoked` is set, this is also forwarded to the
   * WorkOS API so the server verifies the `aud` claim against the same value.
   */
  audience?: string;
}

/**
 * Options for validating an agent credential. `checkForRevoked` and `audience`
 * are only available for `access_token` credentials.
 */
export type ValidateAgentCredentialOptions =
  ValidateAgentApiKeyOptions | ValidateAgentAccessTokenOptions;

export interface SerializedValidateAgentCredentialOptions {
  type: AgentCredentialType;
  credential: string;
  audience?: string;
}

export interface AgentAccessTokenGrantSubjectId {
  format: 'urn:workos:application:actor';
  actor: {
    id: string;
    type: string;
    application?: {
      id: string;
      type: string;
    };
    agent: {
      id: string;
      type: string;
      agentBlueprint: { id: string };
      organization: { id: string };
      user?: { id: string };
    };
  };
}

export interface SerializedAgentAccessTokenGrantSubjectId {
  format: 'urn:workos:application:actor';
  actor: {
    id: string;
    type: string;
    application?: {
      id: string;
      type: string;
    };
    agent: {
      id: string;
      type: string;
      agent_blueprint: { id: string };
      organization: { id: string };
      user?: { id: string };
    };
  };
}

export interface AgentAccessTokenGrant {
  id: string;
  consent?: { id: string };
}

export interface SerializedAgentAccessTokenGrant {
  id: string;
  consent?: { id: string };
}

/**
 * The decoded claims of an agent access token. The required fields are
 * guaranteed present: the SDK rejects a token that is missing any of them
 * rather than returning a partial result.
 */
export interface AgentAccessTokenClaims {
  /** The token issuer (`iss`). */
  issuer: string;
  /** The token audience (`aud`). */
  audience: string | string[];
  /** Unique identifier of the agent registration or agent instance (`sub`). */
  registrationId: string;
  /** The token's unique identifier (`jti`). */
  jti: string;
  /** Unique identifier of the Organization (`org_id` or `sub_id.actor.agent.organization.id`). */
  organizationId: string;
  /** The client ID the token was issued for (`client_id`), if present. */
  clientId?: string;
  /** Unique identifier of the agent blueprint (`agent_blueprint_id` or `sub_id.actor.agent.agent_blueprint.id`), if present. */
  agentBlueprintId?: string;
  /** The permission slugs granted to the token (`permissions`), if present. */
  permissions?: string[];
  /** Unique identifier of the agent session (`sid`), if present. */
  sessionId?: string;
  /** The space-separated scopes granted to the token, if any (`scope`). */
  scope?: string;
  /** The actor the token acts on behalf of, if any (`act`). */
  actor?: { sub: string; sub_profile?: string };
  /** The subject the token classifies itself as (`sub_profile`). */
  subProfile?: SubjectProfile | 'workos:agent';
  /** The structured grant subject identifier (`sub_id`), present on grant-shaped tokens. */
  subId?: AgentAccessTokenGrantSubjectId;
  /** The application grant backing the token (`grant`), present on grant-shaped tokens. */
  grant?: AgentAccessTokenGrant;
  /** The intent declared for the session (`intent`), if present. */
  intent?: { text: string };
  /** The time the delegating user authenticated, in seconds since the epoch (`auth_time`), if present. */
  authTime?: number;
  /** The time the token expires, in seconds since the epoch (`exp`). */
  expiresAt: number;
  /** The time the token was issued, in seconds since the epoch (`iat`). */
  issuedAt: number;
}

/**
 * A verified agent access token payload. Supports both the flat claim shape
 * (top-level `org_id`) and the grant claim shape (`sub_id` carrying the
 * organization under `sub_id.actor.agent.organization.id`). A decoded payload
 * missing the required claims for either shape is rejected as invalid.
 */
export interface SerializedAgentAccessTokenClaims {
  iss: string;
  aud: string | string[];
  sub: string;
  jti: string;
  org_id?: string;
  client_id?: string;
  agent_blueprint_id?: string;
  permissions?: string[];
  sid?: string;
  exp: number;
  iat: number;
  scope?: string;
  act?: { sub: string; sub_profile?: string };
  sub_profile?: SubjectProfile | 'workos:agent';
  sub_id?: SerializedAgentAccessTokenGrantSubjectId;
  grant?: SerializedAgentAccessTokenGrant;
  intent?: { text: string };
  auth_time?: number;
  // A JWT payload may carry additional standard or custom claims.
  [claim: string]: unknown;
}

/** A valid agent credential. */
export interface ValidAgentCredential {
  valid: true;
  /** Unique identifier of the agent registration the credential was issued for. */
  registrationId: string;
  /**
   * An ISO 8601 timestamp of when the credential expires, or `null` when it
   * does not expire.
   */
  expiresAt: Date | null;
  /**
   * The decoded claims of the access token. Populated for `access_token`
   * credentials; `null` for API keys.
   */
  claims: AgentAccessTokenClaims | null;
}

/** An invalid agent credential. */
export interface InvalidAgentCredential {
  valid: false;
  registrationId: null;
  expiresAt: null;
  claims: null;
}

/** The result of validating an agent credential. */
export type AgentCredentialValidation =
  ValidAgentCredential | InvalidAgentCredential;

export interface SerializedAgentCredentialValidation {
  valid: boolean;
  registration_id: string | null;
  expires_at: string | null;
}
