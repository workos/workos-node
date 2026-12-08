// @oagen-ignore-file
import { getEnv } from '../common/utils/env';
import type { IdentityTokenProvider } from './workload-identity-credentials';

/**
 * An identity token provider that reads the token from an environment
 * variable on every call.
 *
 * It does not request the token. The process that sets the variable must
 * request the token for the audience of the client,
 * `urn:workos:client:<client_id>`.
 *
 * @example
 * new WorkloadIdentityCredentials({
 *   clientId: 'client_123',
 *   identityTokenProvider: tokenEnv('MY_PLATFORM_JWT'),
 * });
 */
export function tokenEnv(name: string): IdentityTokenProvider {
  return async () => {
    const token = getEnv(name)?.trim();

    if (!token) {
      throw new Error(
        `The environment variable ${name} is not set or is empty.`,
      );
    }

    return token;
  };
}
