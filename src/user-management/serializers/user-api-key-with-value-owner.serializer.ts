import type {
  UserApiKeyWithValueOwner,
  UserApiKeyWithValueOwnerResponse,
} from '../interfaces/user-api-key-with-value-owner.interface';

export const deserializeUserApiKeyWithValueOwner = (
  response: UserApiKeyWithValueOwnerResponse,
): UserApiKeyWithValueOwner => ({
  type: response.type,
  id: response.id,
  organizationId: response.organization_id,
});
