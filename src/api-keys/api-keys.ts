// @oagen-ignore-file — hand-maintained: preserves the published ApiKeys public API (createOrganizationApiKey(options, requestOptions) idempotency-key handling, deleteApiKey(id) positional param, createValidation(payload) shape, string timestamps).
import { AutoPaginatable } from '../common/utils/pagination';
import { WorkOS } from '../workos';
import {
  ApiKey,
  SerializedApiKey,
  ListOrganizationApiKeysOptions,
  CreateOrganizationApiKeyOptions,
  CreateOrganizationApiKeyRequestOptions,
  CreatedApiKey,
  SerializedCreatedApiKey,
} from './interfaces';
import { deserializeApiKey } from './serializers/api-key.serializer';
import { serializeCreateOrganizationApiKeyOptions } from './serializers/create-organization-api-key-options.serializer';
import { deserializeCreatedApiKey } from './serializers/created-api-key.serializer';
import {
  SerializedValidateApiKeyResponse,
  ValidateApiKeyOptions,
  ValidateApiKeyResponse,
} from './interfaces/validate-api-key.interface';
import { deserializeApiKeyValidationResponse } from './serializers/api-key-validation-response.serializer';
import { CreateApiKeyExpireOptions } from './interfaces/create-api-key-expire-options.interface';
import { ExpireApiKeyResponse } from './interfaces/expire-api-key.interface';
import { serializeExpireApiKey } from './serializers/expire-api-key.serializer';
import { fetchAndDeserialize } from '../common/utils/fetch-and-deserialize';

export class ApiKeys {
  constructor(private readonly workos: WorkOS) {}

  /**
   * Validate API key
   *
   * Validate an API key value and return the API key object if valid.
   * @param payload - Object containing value.
   * @returns {Promise<ApiKeyValidationResponse>}
   * @throws {UnauthorizedException} 401
   * @throws {UnprocessableEntityException} 422
   */
  async createValidation(
    payload: ValidateApiKeyOptions,
  ): Promise<ValidateApiKeyResponse> {
    const { data } = await this.workos.post<SerializedValidateApiKeyResponse>(
      '/api_keys/validations',
      payload,
    );

    return deserializeApiKeyValidationResponse(data);
  }

  /**
   * Delete an API key
   *
   * Permanently deletes an API key. This action cannot be undone. Once deleted, any requests using this API key will fail authentication.
   * @param id - The unique ID of the API key.
   *
   * @example
   * "api_key_01EHZNVPK3SFK441A1RGBFSHRT"
   *
   * @returns {Promise<void>}
   * @throws {NotFoundException} 404
   */
  async deleteApiKey(id: string): Promise<void> {
    await this.workos.delete(`/api_keys/${id}`);
  }

  /**
   * Expire an API key
   *
   * Expire an API key immediately, schedule a future expiration, or clear a scheduled future expiration.
   * @param options - The request options.
   * @param options.id - The unique ID of the API key.
   * @example "api_key_01EHZNVPK3SFK441A1RGBFSHRT"
   * @returns {Promise<ApiKey>}
   * @throws {NotFoundException} 404
   * @throws {ConflictException} 409
   * @throws {UnprocessableEntityException} 422
   */
  async createApiKeyExpire(
    options: CreateApiKeyExpireOptions,
  ): Promise<ApiKey> {
    const { id, ...payload } = options;
    const { data } = await this.workos.post<
      SerializedApiKey,
      ExpireApiKeyResponse
    >(
      `/api_keys/${encodeURIComponent(id)}/expire`,
      serializeExpireApiKey(payload),
    );
    return deserializeApiKey(data);
  }

  /**
   * List API keys for an organization
   *
   * Get a list of all API keys for an organization.
   * @param organizationId - Unique identifier of the Organization.
   *
   * @example
   * "org_01EHZNVPK3SFK441A1RGBFSHRT"
   *
   * @param options - Pagination and filter options.
   * @returns {Promise<AutoPaginatable<ApiKey>>}
   * @throws {NotFoundException} 404
   */
  async listOrganizationApiKeys(
    options: ListOrganizationApiKeysOptions,
  ): Promise<AutoPaginatable<ApiKey>> {
    const { organizationId, ...paginationOptions } = options;

    return new AutoPaginatable(
      await fetchAndDeserialize<SerializedApiKey, ApiKey>(
        this.workos,
        `/organizations/${organizationId}/api_keys`,
        deserializeApiKey,
        paginationOptions,
      ),
      (params) =>
        fetchAndDeserialize<SerializedApiKey, ApiKey>(
          this.workos,
          `/organizations/${organizationId}/api_keys`,
          deserializeApiKey,
          params,
        ),
      paginationOptions,
    );
  }

  /**
   * Create an API key for an organization
   *
   * Create a new API key for an organization.
   * @param organizationId - Unique identifier of the Organization.
   *
   * @example
   * "org_01EHZNVPK3SFK441A1RGBFSHRT"
   *
   * @param options - Object containing name.
   * @returns {Promise<ApiKeyWithValue>}
   * @throws {NotFoundException} 404
   * @throws {UnprocessableEntityException} 422
   */
  async createOrganizationApiKey(
    options: CreateOrganizationApiKeyOptions,
    requestOptions: CreateOrganizationApiKeyRequestOptions = {},
  ): Promise<CreatedApiKey> {
    const { organizationId } = options;

    const { data } = await this.workos.post<SerializedCreatedApiKey>(
      `/organizations/${organizationId}/api_keys`,
      serializeCreateOrganizationApiKeyOptions(options),
      requestOptions,
    );

    return deserializeCreatedApiKey(data);
  }
}
