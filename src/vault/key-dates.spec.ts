import fetch from 'jest-fetch-mock';
import { fetchOnce } from '../common/utils/test-utils';
import { WorkOS } from '../workos';
import key from './fixtures/vault-key.json';

describe('Vault key timestamps', () => {
  const workos = new WorkOS('sk_test_example');
  beforeEach(() => fetch.resetMocks());

  it('converts each rotation and the next scheduled rotation to dates', async () => {
    const rotations = ['2025-06-15T10:30:00.000Z', '2026-06-15T10:30:00.000Z'];
    fetchOnce({ ...key, rotations });

    const result = await workos.vault.getKey({ id: key.id });
    expect(result.rotations).toEqual(rotations.map((stamp) => new Date(stamp)));
    expect(result.keyRotation?.nextRotation).toEqual(
      new Date(key.key_rotation.next_rotation),
    );
    expect(result.scheduledDeletion).toBeNull();
  });

  it('accepts keys without a rotation history', async () => {
    fetchOnce({ ...key, rotations: null, key_rotation: null });

    const result = await workos.vault.getKey({ id: key.id });
    expect(result.rotations).toBeNull();
    expect(result.keyRotation).toBeNull();
  });
});
