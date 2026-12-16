import fetch from 'jest-fetch-mock';
import { fetchBody, fetchOnce } from '../common/utils/test-utils';
import { WorkOS } from '../workos';

describe('AuditLogs.createEvent timestamps', () => {
  const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');
  const event = {
    action: 'document.read',
    actor: { id: 'user_123', type: 'user' },
    targets: [{ id: 'doc_123', type: 'document' }],
    context: { location: '127.0.0.1' },
  };

  beforeEach(() => {
    fetch.resetMocks();
    fetchOnce({ success: true });
  });

  it('omits occurred_at when no timestamp is supplied', async () => {
    await workos.auditLogs.createEvent({ organizationId: 'org_123', event });

    expect(fetchBody()).toMatchObject({
      organization_id: 'org_123',
      event: { action: event.action },
    });
    expect(fetchBody().event).not.toHaveProperty('occurred_at');
  });

  it('omits occurred_at when occurredAt is undefined', async () => {
    await workos.auditLogs.createEvent({
      organizationId: 'org_123',
      event: { ...event, occurredAt: undefined },
    });

    expect(fetchBody().event).not.toHaveProperty('occurred_at');
  });

  it('serializes a supplied date as an ISO 8601 timestamp', async () => {
    const occurredAt = new Date('2026-11-03T12:34:56.789Z');
    await workos.auditLogs.createEvent({
      organizationId: 'org_123',
      event: { ...event, occurredAt },
    });

    expect(fetchBody().event.occurred_at).toBe('2026-11-03T12:34:56.789Z');
  });
});
