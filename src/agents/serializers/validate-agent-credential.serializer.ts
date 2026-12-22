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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function isValidGrantSubjectId(
  value: unknown,
): value is SerializedAgentAccessTokenGrantSubjectId {
  if (!isRecord(value) || value.format !== 'urn:workos:application:actor') {
    return false;
  }
  const { actor } = value;
  if (
    !isRecord(actor) ||
    typeof actor.id !== 'string' ||
    typeof actor.type !== 'string'
  ) {
    return false;
  }
  const { agent } = actor;
  if (
    !isRecord(agent) ||
    typeof agent.id !== 'string' ||
    typeof agent.type !== 'string'
  ) {
    return false;
  }
  return (
    isRecord(agent.agent_blueprint) &&
    typeof agent.agent_blueprint.id === 'string' &&
    isRecord(agent.organization) &&
    typeof agent.organization.id === 'string'
  );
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
  const validSubId = isValidGrantSubjectId(payload.sub_id)
    ? payload.sub_id
    : undefined;
  const organizationId =
    typeof payload.org_id === 'string'
      ? payload.org_id
      : validSubId!.actor.agent.organization.id;
  const agentBlueprintId =
    payload.agent_blueprint_id ?? validSubId?.actor.agent.agent_blueprint.id;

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
    ...(validSubId !== undefined && {
      subId: deserializeGrantSubjectId(validSubId),
    }),
    ...(payload.grant !== undefined && { grant: payload.grant }),
    ...(payload.intent !== undefined && { intent: payload.intent }),
    ...(payload.auth_time !== undefined && { authTime: payload.auth_time }),
    expiresAt: payload.exp,
    issuedAt: payload.iat,
  };
}
