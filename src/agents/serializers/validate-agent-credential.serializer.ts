import {
  AgentAccessTokenClaims,
  AgentAccessTokenGrantSubjectId,
  AgentCredentialValidation,
  SerializedAgentAccessTokenClaims,
  SerializedAgentAccessTokenGrantSubjectId,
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

function deserializeGrantSubjectId(
  subId: SerializedAgentAccessTokenGrantSubjectId,
): AgentAccessTokenGrantSubjectId {
  const { actor } = subId;
  return {
    format: subId.format,
    actor: {
      id: actor.id,
      type: actor.type,
      ...(actor.application !== undefined && {
        application: actor.application,
      }),
      agent: {
        id: actor.agent.id,
        type: actor.agent.type,
        agentBlueprint: actor.agent.agent_blueprint,
        organization: actor.agent.organization,
        ...(actor.agent.user !== undefined && { user: actor.agent.user }),
      },
    },
  };
}

export function deserializeAgentAccessTokenClaims(
  payload: SerializedAgentAccessTokenClaims,
): AgentAccessTokenClaims {
  const organizationId =
    typeof payload.org_id === 'string'
      ? payload.org_id
      : payload.sub_id!.actor.agent.organization.id;
  const agentBlueprintId =
    payload.agent_blueprint_id ??
    payload.sub_id?.actor.agent.agent_blueprint.id;

  return {
    issuer: payload.iss,
    audience: payload.aud,
    registrationId: payload.sub,
    jti: payload.jti,
    organizationId,
    ...(payload.client_id !== undefined && { clientId: payload.client_id }),
    ...(agentBlueprintId !== undefined && { agentBlueprintId }),
    ...(payload.permissions !== undefined && {
      permissions: payload.permissions,
    }),
    ...(payload.sid !== undefined && { sessionId: payload.sid }),
    scope: payload.scope,
    actor: payload.act,
    subProfile: payload.sub_profile,
    ...(payload.sub_id !== undefined && {
      subId: deserializeGrantSubjectId(payload.sub_id),
    }),
    ...(payload.grant !== undefined && { grant: payload.grant }),
    ...(payload.intent !== undefined && { intent: payload.intent }),
    ...(payload.auth_time !== undefined && { authTime: payload.auth_time }),
    expiresAt: payload.exp,
    issuedAt: payload.iat,
  };
}
