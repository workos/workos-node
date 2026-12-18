// @oagen-ignore-file
// Keep missing config undefined and preserve the nullable installation.
import type {
  DataIntegration,
  DataIntegrationResponse,
} from '../interfaces/data-integration.interface';
import { deserializeDataIntegrationCredential } from './data-integration-credential.serializer';
import { deserializeDataIntegrationInstallation } from './data-integration-installation.serializer';
import { deserializeDataIntegrationCustomProvider } from './data-integration-custom-provider.serializer';

export const deserializeDataIntegration = (
  response: DataIntegrationResponse,
): DataIntegration => ({
  object: response.object,
  id: response.id,
  slug: response.slug,
  integrationType: response.integration_type,
  ownership: response.ownership,
  description: response.description ?? null,
  enabled: response.enabled,
  state: response.state,
  scopes: response.scopes ?? null,
  redirectUri: response.redirect_uri,
  authMethods: response.auth_methods,
  credentials:
    response.credentials != null
      ? deserializeDataIntegrationCredential(response.credentials)
      : null,
  installation:
    response.installation != null
      ? deserializeDataIntegrationInstallation(response.installation)
      : null,
  config: response.config,
  customProvider:
    response.custom_provider != null
      ? deserializeDataIntegrationCustomProvider(response.custom_provider)
      : null,
  createdAt: new Date(response.created_at),
  updatedAt: new Date(response.updated_at),
});
