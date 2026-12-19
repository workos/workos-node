import fetch from 'jest-fetch-mock';
import { WorkOS } from '../workos';
import { sealData } from '../common/crypto/seal';
import {
  AuthenticateWithSessionCookieFailureReason,
  RefreshSessionFailureReason,
} from './interfaces';

describe('CookieSession accessToken validation', () => {
  const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU', {
    clientId: 'client_123',
  });
  const cookiePassword = 'alongcookiesecretmadefortestingsessions';
  const user = {
    id: 'user_01H5JQDV7R7ATEYZDEG0W5PRYS',
    email: 'test01@example.com',
  };

  const loadCookieSession = async (accessToken?: string) => {
    const sessionData = await sealData(
      {
        ...(accessToken !== undefined ? { accessToken } : {}),
        refreshToken: 'def456',
        user,
      },
      { password: cookiePassword },
    );

    return workos.userManagement.loadSealedSession({
      sessionData,
      cookiePassword,
    });
  };

  beforeEach(() => fetch.resetMocks());

  it.each([
    { label: 'missing', accessToken: undefined },
    { label: 'malformed', accessToken: 'not-a-valid-jwt' },
  ])(
    'returns invalid_session_cookie in refresh when accessToken is $label',
    async ({ accessToken }) => {
      const session = await loadCookieSession(accessToken);

      expect(await session.refresh()).toEqual({
        authenticated: false,
        reason: RefreshSessionFailureReason.INVALID_SESSION_COOKIE,
        retryable: false,
      });
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it.each([
    { label: 'missing', accessToken: undefined },
    { label: 'malformed', accessToken: 'not-a-valid-jwt' },
  ])(
    'throws invalid_session_cookie in getLogoutUrl when accessToken is $label',
    async ({ accessToken }) => {
      const session = await loadCookieSession(accessToken);

      await expect(session.getLogoutUrl()).rejects.toThrow(
        AuthenticateWithSessionCookieFailureReason.INVALID_SESSION_COOKIE,
      );
    },
  );
});
