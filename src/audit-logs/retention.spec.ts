import fetch from 'jest-fetch-mock';
import { fetchBody, fetchOnce } from '../common/utils/test-utils';
import { WorkOS } from '../workos';
import auditLogsRetentionFixture from './fixtures/audit-logs-retention.json';

it('sends a day count without a named retention period', async () => {
  fetch.resetMocks();
  fetchOnce(auditLogsRetentionFixture);
  const workos = new WorkOS('sk_test_example');
  await workos.auditLogs.updateOrganizationAuditLogsRetention({
    id: 'org_test',
    retentionPeriodInDays: 30,
  });
  expect(fetchBody()).toEqual({ retention_period_in_days: 30 });
});
