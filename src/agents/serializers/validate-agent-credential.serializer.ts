import {
  AgentAccessTokenClaims,
  AgentCredentialValidation,
  SerializedAgentAccessTokenClaims,
  SerializedAgentCredentialValidation,
  SerializedValidateAgentCredentialOptions,
  ValidateAgentCredentialOptions,
} from '../interfaces/validate-agent-credential.interface';

export function serializeValidateAgentCredentialOptions(
  options: ValidateAgentCredentialOptions,
): SerializedValidateAgentCredentialOptions {
  return {
    type: options.type,
    credential: options.credential,
    // Only access_token credentials carry an audience; forwarding it lets the
    // server verify the JWT `aud` claim against the same value.
    ...(options.type === 'access_token' &&
      options.audience !== undefined && { audience: options.audience }),
  };
}

export function deserializeAgentCredentialValidation(
  validation: SerializedAgentCredentialValidation,
): AgentCredentialValidation {
  // A valid credential is always bound to a registration; treat a missing
  // registration id as invalid rather than surfacing an empty identifier.
  if (!validation.valid || validation.registration_id == null) {
    return {
      valid: false,
      registrationId: null,
      expiresAt: null,
      claims: null,
    };
  }

  return {
    valid: true,
    registrationId: validation.registration_id,
    expiresAt:
      validation.expires_at != null ? new Date(validation.expires_at) : null,
    claims: null,
  };
}

export function deserializeAgentAccessTokenClaims(
  payload: SerializedAgentAccessTokenClaims,
): AgentAccessTokenClaims {
  return {
    issuer: payload.iss,
    audience: payload.aud,
    registrationId: payload.sub,
    jti: payload.jti,
    organizationId: payload.org_id,
    scope: payload.scope,
    actor: payload.act,
    subProfile: payload.sub_profile,
    expiresAt: payload.exp,
    issuedAt: payload.iat,
  };
}
