import fetch from 'jest-fetch-mock';
import { fetchOnce } from '../common/utils/test-utils';
import { WorkOS } from '../workos';
import endpoint from './fixtures/webhook-endpoint.json';

describe('Webhook endpoints with scoped API keys', () => {
  const workos = new WorkOS('sk_test_example');
  beforeEach(() => fetch.resetMocks());

  it('returns endpoint details when the API omits the signing secret', async () => {
    fetchOnce({ ...endpoint, secret: undefined });
    const result = await workos.webhooks.getWebhookEndpoint({
      id: endpoint.id,
    });

    expect(result.id).toBe(endpoint.id);
    expect(result.secret).toBeUndefined();
    expect(result.createdAt).toEqual(new Date(endpoint.created_at));
  });
});
