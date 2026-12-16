import { PaginationOptions } from '../../common/interfaces/pagination-options.interface';

export interface ListAuthorizationResourcesOptions extends PaginationOptions {
  resourceExternalId?: string;
  organizationId?: string;
  resourceTypeSlug?: string;
  parentResourceId?: string;
  parentResourceTypeSlug?: string;
  parentExternalId?: string;
}

export interface SerializedListAuthorizationResourcesOptions extends PaginationOptions {
  organization_id?: string;
  resource_type_slug?: string;
  parent_resource_id?: string;
  parent_resource_type_slug?: string;
  parent_external_id?: string;
}
