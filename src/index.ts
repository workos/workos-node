// @oagen-ignore-file
import { SubtleCryptoProvider } from './common/crypto/subtle-crypto-provider';
import { CryptoProvider } from './common/crypto/crypto-provider';

import { HttpClient } from './common/net/http-client';
import { FetchHttpClient } from './common/net/fetch-client';

import { Actions } from './actions/actions';
import { Webhooks } from './webhooks/webhooks';
import { WorkOS } from './workos';
import { WorkOSOptions } from './common/interfaces';

export * from './actions/interfaces';
export * from './agents/interfaces';
export * from './api-keys/interfaces';
export * from './audit-logs/interfaces';
export * from './authorization/interfaces';
export * from './connect/interfaces';
export * from './common/exceptions';
export * from './common/interfaces';
export * from './common/utils/pagination';
export * from './directory-sync/interfaces';
export * from './events/interfaces';
export * from './feature-flags/interfaces';
export { FeatureFlagsRuntimeClient } from './feature-flags/runtime-client';
export { CreateRuleWithTargetsError } from './feature-flags/create-rule-with-targets-error';
export * from './groups/interfaces';
export * from './multi-factor-auth/interfaces';
export * from './organizations/interfaces';
export * from './organization-domains/interfaces';
export * from './organizations-issuer-trusts/interfaces';
export * from './passwordless/interfaces';
export * from './pipes/interfaces';
export type { DataIntegrationCredentials } from './pipes/interfaces/data-integration-credentials.interface';
export * from './admin-portal/interfaces';
export * from './radar/interfaces';
export * from './roles/interfaces';
export * from './sso/interfaces';
export * from './user-management/interfaces';
export { CookieSession } from './user-management/session';
export * from './vault/interfaces';
export * from './webhooks/interfaces';
export * from './widgets/interfaces';
export * from './workload-identity';
// Reads the file system, so it is not part of the worker entry.
export { tokenFile } from './workload-identity/token-file';
export * from './pkce/pkce';
export {
  createWorkOS,
  type PublicWorkOS,
  type PublicUserManagement,
  type PublicSSO,
  type PublicClientOptions,
  type ConfidentialClientOptions,
  type CredentialsClientOptions,
} from './factory';

class WorkOSNode extends WorkOS {
  /** @override */
  createHttpClient(options: WorkOSOptions, userAgent: string): HttpClient {
    const headers: Record<string, string> = {};

    const configHeaders = options.config?.headers;
    if (configHeaders) {
      if (configHeaders instanceof Headers) {
        configHeaders.forEach((v, k) => (headers[k] = v));
      } else if (Array.isArray(configHeaders)) {
        configHeaders.forEach(([k, v]) => (headers[k] = v));
      } else {
        Object.assign(headers, configHeaders);
      }
    }

    headers['User-Agent'] = userAgent;

    const opts = {
      ...options.config,
      timeout: options.timeout,
      maxRetries: options.maxRetries,
      headers,
    };

    return new FetchHttpClient(this.baseURL, opts, options.fetchFn, {
      credentials: this.requestCredentials,
    });
  }

  /** @override */
  createWebhookClient(): Webhooks {
    return new Webhooks(this);
  }

  override getCryptoProvider(): CryptoProvider {
    return new SubtleCryptoProvider();
  }

  /** @override */
  createActionsClient(): Actions {
    return new Actions(this.getCryptoProvider());
  }

  /** @override */
  emitWarning(warning: string): void {
    return process.emitWarning(warning, 'WorkOS');
  }
}

export { WorkOSNode as WorkOS };
