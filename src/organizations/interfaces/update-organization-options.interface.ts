import type {
  UpdateOrganization,
  UpdateOrganizationResponse,
} from './update-organization.interface';

export interface UpdateOrganizationOptions extends UpdateOrganization {
  organization: string;
}

export type SerializedUpdateOrganizationOptions = UpdateOrganizationResponse;
