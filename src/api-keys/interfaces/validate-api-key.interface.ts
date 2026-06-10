// @oagen-ignore-file — hand-maintained: preserves the published ValidateApiKeyResponse and SerializedValidateApiKeyResponse names.
import { ApiKey, SerializedApiKey } from './api-key.interface';

export interface ValidateApiKeyOptions {
  /** The value for an API key. */
  value: string;
}

/** Wire shape of the validate API key request payload. */
export interface ValidateApiKeyOptionsResponse {
  value: string;
}

export interface ValidateApiKeyResponse {
  apiKey: ApiKey | null;
}

export interface SerializedValidateApiKeyResponse {
  api_key: SerializedApiKey | null;
}
