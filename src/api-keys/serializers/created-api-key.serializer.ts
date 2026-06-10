import {
  CreatedApiKey,
  SerializedCreatedApiKey,
} from '../interfaces/created-api-key.interface';
import { deserializeOrganizationApiKeyWithValue } from './organization-api-key-with-value.serializer';

export function deserializeCreatedApiKey(
  apiKey: SerializedCreatedApiKey,
): CreatedApiKey {
  const model = deserializeOrganizationApiKeyWithValue({
    ...apiKey,
    expires_at: apiKey.expires_at ?? null,
  });

  return {
    object: model.object,
    id: model.id,
    owner: model.owner,
    name: model.name,
    obfuscatedValue: model.obfuscatedValue,
    value: model.value,
    lastUsedAt: apiKey.last_used_at,
    expiresAt: apiKey.expires_at ?? null,
    permissions: model.permissions,
    createdAt: apiKey.created_at,
    updatedAt: apiKey.updated_at,
  };
}
