export interface UpdateAuthorizationResourceByExternalIdOptions {
  organizationId: string;
  resourceTypeSlug: string;
  externalId: string;
  parentResourceId?: string;
  parentResourceExternalId?: string;
  parentResourceTypeSlug?: string;
  name?: string;
  description?: string | null;
}
