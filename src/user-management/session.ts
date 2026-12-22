// @oagen-ignore-file
import { AuthenticationException } from '../common/exceptions/authentication.exception';
import { GenericServerException } from '../common/exceptions/generic-server.exception';
import { OauthException } from '../common/exceptions/oauth.exception';
import { RateLimitExceededException } from '../common/exceptions/rate-limit-exceeded.exception';
import {
  UserManagementAccessToken,
  AuthenticateWithSessionCookieFailedResponse,
  AuthenticateWithSessionCookieFailureReason,
  AuthenticateWithSessionCookieSuccessResponse,
  AuthenticationResponse,
  RefreshSessionFailureReason,
  RefreshSessionResponse,
  TerminalRefreshSessionFailureReason,
} from './interfaces';
import { UserManagement } from './user-management';
import { unsealData } from '../common/crypto/seal';
import {
  deserializeSessionCookieData,
  SealedSessionCookieData,
} from './serializers/session-cookie-data.serializer';
import { getJose } from '../utils/jose';

type RefreshOptions = {
  cookiePassword?: string;
  organizationId?: string;
};

export class CookieSession {
  private userManagement: UserManagement;
  private cookiePassword: string;
  private sessionData: string;

  constructor(
    userManagement: UserManagement,
    sessionData: string,
    cookiePassword: string,
  ) {
    if (!cookiePassword) {
      throw new Error('cookiePassword is required');
    }

    this.userManagement = userManagement;
    this.cookiePassword = cookiePassword;
    this.sessionData = sessionData;
  }

  /**
   * Authenticates a user with a session cookie.
   *
   * @returns An object indicating whether the authentication was successful or not. If successful, it will include the user's session data.
   */
  async authenticate(): Promise<
    | AuthenticateWithSessionCookieSuccessResponse
    | AuthenticateWithSessionCookieFailedResponse
  > {
    if (!this.sessionData) {
      return {
        authenticated: false,
        reason:
          AuthenticateWithSessionCookieFailureReason.NO_SESSION_COOKIE_PROVIDED,
      };
    }

    // unsealData returns {} for known seal errors (expired, bad hmac, etc.)
    // Unknown errors propagate - don't catch them as "invalid session"
    const session = deserializeSessionCookieData(
      await unsealData<SealedSessionCookieData>(this.sessionData, {
        password: this.cookiePassword,
      }),
    );

    if (!session.accessToken) {
      return {
        authenticated: false,
        reason:
          AuthenticateWithSessionCookieFailureReason.INVALID_SESSION_COOKIE,
      };
    }

    const claims = await this.userManagement.verifyAccessToken(
      session.accessToken,
    );

    if (!claims) {
      return {
        authenticated: false,
        reason: AuthenticateWithSessionCookieFailureReason.INVALID_JWT,
      };
    }

    const {
      sid: sessionId,
      org_id: organizationId,
      role,
      roles,
      permissions,
      entitlements,
      feature_flags: featureFlags,
    } = claims;

    return {
      authenticated: true,
      sessionId,
      organizationId,
      role,
      roles,
      permissions,
      entitlements,
      featureFlags,
      user: session.user,
      authenticationMethod: session.authenticationMethod,
      impersonator: session.impersonator,
      accessToken: session.accessToken,
    };
  }

  /**
   * Refreshes the user's session.
   *
   * @param options - Optional options for refreshing the session.
   * @param options.cookiePassword - The password to use for the new session cookie.
   * @param options.organizationId - The organization ID to use for the new session cookie.
   * @returns An object indicating whether the refresh was successful or not. If successful, it will include the new sealed session data.
   */
  async refresh(options: RefreshOptions = {}): Promise<RefreshSessionResponse> {
    const { decodeJwt } = await getJose();
    const session = deserializeSessionCookieData(
      await unsealData<SealedSessionCookieData>(this.sessionData, {
        password: this.cookiePassword,
      }),
    );

    if (!session.refreshToken || !session.user) {
      return {
        authenticated: false,
        reason: RefreshSessionFailureReason.INVALID_SESSION_COOKIE,
        retryable: false,
      };
    }

    const sessionClaims = await tryDecodeJwt(session.accessToken);
    if (!sessionClaims) {
      return {
        authenticated: false,
        reason: RefreshSessionFailureReason.INVALID_SESSION_COOKIE,
        retryable: false,
      };
    }

    const { org_id: organizationIdFromUserManagementAccessToken } =
      sessionClaims;

    try {
      const cookiePassword = options.cookiePassword ?? this.cookiePassword;

      const authenticationResponse =
        await this.userManagement.authenticateWithRefreshToken({
          clientId: this.userManagement.clientId as string,
          refreshToken: session.refreshToken,
          organizationId:
            options.organizationId ??
            organizationIdFromUserManagementAccessToken,
          session: {
            // We want to store the new sealed session in this class instance, so this always needs to be true
            sealSession: true,
            cookiePassword,
          },
        });

      // Update the password if a new one was provided
      if (options.cookiePassword) {
        this.cookiePassword = options.cookiePassword;
      }

      this.sessionData = authenticationResponse.sealedSession as string;

      const {
        sid: sessionId,
        org_id: organizationId,
        role,
        roles,
        permissions,
        entitlements,
        feature_flags: featureFlags,
      } = decodeJwt<UserManagementAccessToken>(
        authenticationResponse.accessToken,
      );

      // TODO: Returning `session` here means there's some duplicated data.
      // Slim down the return type in a future major version.
      //
      // `user` and `impersonator` come from the refresh response, which is
      // also what the new sealed cookie stores. The unsealed cookie holds the
      // values from before the refresh and can be stale (e.g. a profile update
      // or an impersonation that has since ended).
      return {
        authenticated: true,
        sealedSession: authenticationResponse.sealedSession,
        session: authenticationResponse as AuthenticationResponse,
        authenticationMethod: authenticationResponse.authenticationMethod,
        sessionId,
        organizationId,
        role,
        roles,
        permissions,
        entitlements,
        featureFlags,
        user: authenticationResponse.user,
        impersonator: authenticationResponse.impersonator,
      };
    } catch (error) {
      // Terminal authentication failures — the session is over. Surface a
      // typed unauthenticated result so callers redirect to sign in.
      const terminalReason = classifyTerminalRefreshError(error);
      if (terminalReason) {
        return {
          authenticated: false,
          reason: terminalReason,
          retryable: false,
        };
      }

      // Transient/operational failures — the refresh token is likely still
      // valid. Surface a retryable result so callers keep the existing session
      // and retry later rather than signing the user out.
      const retryableFailure = classifyRetryableRefreshError(error);
      if (retryableFailure) {
        return retryableFailure;
      }

      throw error;
    }
  }

  /**
   * Gets the URL to redirect the user to for logging out.
   *
   * Works for sessions whose access token has expired. The sealed cookie is
   * already authenticated by its encryption, so the session ID is read from
   * the access token without verifying it.
   *
   * @returns The URL to redirect the user to for logging out.
   */
  async getLogoutUrl({
    returnTo,
  }: { returnTo?: string } = {}): Promise<string> {
    if (!this.sessionData) {
      throw new Error(
        `Failed to extract session ID for logout URL: ${AuthenticateWithSessionCookieFailureReason.NO_SESSION_COOKIE_PROVIDED}`,
      );
    }

    const { accessToken } = await unsealData<SealedSessionCookieData>(
      this.sessionData,
      { password: this.cookiePassword },
    );

    const tokenClaims = await tryDecodeJwt(accessToken);

    if (!tokenClaims) {
      throw new Error(
        `Failed to extract session ID for logout URL: ${AuthenticateWithSessionCookieFailureReason.INVALID_SESSION_COOKIE}`,
      );
    }

    return this.userManagement.getLogoutUrl({
      sessionId: tokenClaims.sid,
      returnTo,
    });
  }
}

/**
 * Decodes a sealed session's access token without verifying its signature,
 * returning `undefined` when the token is missing or malformed.
 */
async function tryDecodeJwt(
  token: string | undefined,
): Promise<UserManagementAccessToken | undefined> {
  if (!token) {
    return undefined;
  }

  const { decodeJwt } = await getJose();

  try {
    return decodeJwt<UserManagementAccessToken>(token);
  } catch {
    return undefined;
  }
}

/**
 * Classifies an error thrown while refreshing as a terminal authentication
 * failure — the session is over and the user must re-authenticate — returning
 * the matching failure reason, or `null` when the error is not a recognized
 * terminal failure (and may still be retryable or should be rethrown).
 */
function classifyTerminalRefreshError(
  error: unknown,
): TerminalRefreshSessionFailureReason | null {
  // `invalid_grant` is not an authentication-error code, so the client wraps it
  // as an `OauthException`.
  if (
    error instanceof OauthException &&
    error.error === RefreshSessionFailureReason.INVALID_GRANT
  ) {
    return RefreshSessionFailureReason.INVALID_GRANT;
  }

  // `mfa_enrollment` and `sso_required` are authentication-error codes, so
  // `handleHttpError` wraps them as an `AuthenticationException` (a subclass of
  // `GenericServerException`), never an `OauthException`.
  if (error instanceof AuthenticationException) {
    const code: string = error.code;
    if (code === RefreshSessionFailureReason.MFA_ENROLLMENT) {
      return RefreshSessionFailureReason.MFA_ENROLLMENT;
    }
    if (code === RefreshSessionFailureReason.SSO_REQUIRED) {
      return RefreshSessionFailureReason.SSO_REQUIRED;
    }
  }

  return null;
}

function classifyRetryableRefreshError(
  error: unknown,
): RefreshSessionResponse | null {
  // 429 — the server asked us to back off (e.g. short-lived refresh
  // contention). Checked first to surface the parsed `Retry-After`.
  if (error instanceof RateLimitExceededException) {
    return {
      authenticated: false,
      reason: RefreshSessionFailureReason.RATE_LIMIT_EXCEEDED,
      retryable: true,
      retryAfter: error.retryAfter ?? undefined,
      error,
    };
  }

  // Classify by HTTP status regardless of which exception wraps it — a request
  // timeout, for example, surfaces as an `OauthException` (status 408) because
  // the transport gives it an `error` body.
  const status = getErrorStatus(error);

  if (status === 429) {
    return {
      authenticated: false,
      reason: RefreshSessionFailureReason.RATE_LIMIT_EXCEEDED,
      retryable: true,
      error,
    };
  }

  if (status === 408) {
    return {
      authenticated: false,
      reason: RefreshSessionFailureReason.TIMEOUT,
      retryable: true,
      error,
    };
  }

  if (status !== undefined && status >= 500) {
    return {
      authenticated: false,
      reason: RefreshSessionFailureReason.SERVER_ERROR,
      retryable: true,
      error,
    };
  }

  // Network-level failures (dropped connection, DNS, connection reset) surface
  // from the transport as a `TypeError`, which the client rewraps as a generic
  // `Error` with the original attached as `cause`.
  if (isNetworkError(error)) {
    return {
      authenticated: false,
      reason: RefreshSessionFailureReason.NETWORK_ERROR,
      retryable: true,
      error,
    };
  }

  return null;
}

function getErrorStatus(error: unknown): number | undefined {
  if (
    error instanceof OauthException ||
    error instanceof GenericServerException
  ) {
    return error.status;
  }

  return undefined;
}

function isNetworkError(error: unknown): boolean {
  return (
    error instanceof TypeError ||
    (error instanceof Error && error.cause instanceof TypeError)
  );
}
