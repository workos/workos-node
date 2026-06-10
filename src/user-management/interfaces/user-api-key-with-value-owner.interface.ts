/** The entity that owns the API Key. */
export interface UserApiKeyWithValueOwner {
  /** The type of the API Key owner. */
  type: 'user';
  /** Unique identifier of the API Key owner. */
  id: string;
  /** Unique identifier of the organization the API Key can access. */
  organizationId: string;
}

export interface UserApiKeyWithValueOwnerResponse {
  type: 'user';
  id: string;
  organization_id: string;
}
