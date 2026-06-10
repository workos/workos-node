// @oagen-ignore-file — hand-maintained: preserves string timestamps on the published ApiKey shape.
import { ApiKey, SerializedApiKey } from '../interfaces/api-key.interface';
import { deserializeApiKeyOwner } from './api-key-owner.serializer';
import { deserializeOrganizationApiKey } from './organization-api-key.serializer';

export function deserializeApiKey(apiKey: SerializedApiKey): ApiKey {
  const model = deserializeOrganizationApiKey({
    ...apiKey,
    expires_at: apiKey.expires_at ?? null,
  });

  return {
    object: model.object,
    id: model.id,
    owner: deserializeApiKeyOwner(apiKey.owner),
    name: model.name,
    obfuscatedValue: model.obfuscatedValue,
    lastUsedAt: apiKey.last_used_at,
    expiresAt: apiKey.expires_at ?? null,
    permissions: model.permissions,
    createdAt: apiKey.created_at,
    updatedAt: apiKey.updated_at,
  };
}
