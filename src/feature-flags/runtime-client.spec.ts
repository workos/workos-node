import fetch from 'jest-fetch-mock';
import { fetchOnce, fetchURL } from '../common/utils/test-utils';
import { UnauthorizedException } from '../common/exceptions';
import { WorkOS } from '../workos';
import { FeatureFlagsRuntimeClient } from './runtime-client';
import { FlagPollResponse } from './interfaces';

const workos = new WorkOS('sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU');

const pollResponse: FlagPollResponse = {
  version: 2,
  flags: {
    'flag-a': {
      slug: 'flag-a',
      enabled: true,
      default_value: true,
      off_value: false,
      rules: [],
    },
    'flag-b': {
      slug: 'flag-b',
      enabled: true,
      default_value: false,
      off_value: false,
      rules: [
        {
          id: 'rule_user',
          kind: 'conditions',
          value: true,
          conditions: [
            { target_type: 'user', operator: 'one_of', values: ['user_123'] },
          ],
        },
      ],
    },
  },
};
const { 'flag-a': flagA, 'flag-b': flagB } = pollResponse.flags;

describe('FeatureFlagsRuntimeClient', () => {
  beforeEach(() => {
    fetch.resetMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  function createClientAndWait(
    options?: Parameters<typeof workos.featureFlags.createRuntimeClient>[0],
  ): FeatureFlagsRuntimeClient {
    fetchOnce(pollResponse);
    const client = workos.featureFlags.createRuntimeClient(options);
    return client;
  }

  describe('polling', () => {
    it('starts polling on construction', async () => {
      const client = createClientAndWait();

      // First poll happens immediately in constructor
      await jest.advanceTimersByTimeAsync(0);
      expect(fetchURL()).toContain('/sdk/feature-flags');

      client.close();
    });
  });

  describe('waitUntilReady', () => {
    it('resolves after first successful poll', async () => {
      const client = createClientAndWait();

      let resolved = false;
      client.waitUntilReady().then(() => {
        resolved = true;
      });

      await jest.advanceTimersByTimeAsync(0);
      // Allow microtasks to flush
      await Promise.resolve();
      expect(resolved).toBe(true);

      client.close();
    });

    it('resolves immediately with bootstrap flags', async () => {
      fetchOnce(pollResponse);
      const client = workos.featureFlags.createRuntimeClient({
        bootstrapFlags: pollResponse,
      });

      // waitUntilReady should resolve immediately since bootstrap flags were provided
      await client.waitUntilReady();

      // Handle the poll that fires in constructor
      await jest.advanceTimersByTimeAsync(0);

      client.close();
    });

    it('rejects after timeoutMs', async () => {
      // Don't provide a fetch response so the poll hangs
      fetch.mockResponseOnce(
        () => new Promise(() => {}), // never resolves
      );
      const client = workos.featureFlags.createRuntimeClient({
        requestTimeoutMs: 50,
      });

      // Suppress error events from the client
      client.on('error', () => {});

      const promise = client.waitUntilReady({ timeoutMs: 100 });

      // Use synchronous timer advancement to avoid async rejection propagation
      jest.advanceTimersByTime(150);

      await expect(promise).rejects.toThrow('waitUntilReady timed out');

      client.close();
    });
  });

  describe('close', () => {
    it('stops polling', async () => {
      const client = createClientAndWait();
      await jest.advanceTimersByTimeAsync(0);

      client.close();

      fetchOnce(pollResponse);
      await jest.advanceTimersByTimeAsync(60_000);

      // Only the initial poll should have happened
      expect(fetch.mock.calls.length).toBe(1);
    });

    it('aborts the in-flight poll request', async () => {
      fetch.mockResponseOnce(() => new Promise(() => {}));
      const client = workos.featureFlags.createRuntimeClient();
      await jest.advanceTimersByTimeAsync(0);
      const signal = fetch.mock.calls[0][1]?.signal;
      expect(signal?.aborted).toBe(false);

      client.close();

      expect(signal?.aborted).toBe(true);
    });
  });

  describe('requestTimeoutMs', () => {
    it('emits a timeout error when a poll takes too long', async () => {
      fetch.mockResponseOnce(() => new Promise(() => {}));
      const client = workos.featureFlags.createRuntimeClient({
        requestTimeoutMs: 50,
      });
      const errors: Error[] = [];
      client.on('error', (err) => errors.push(err));

      await jest.advanceTimersByTimeAsync(50);

      expect(errors).toHaveLength(1);
      expect(errors[0].message).toBe('Request timed out');

      client.close();
    });

    it('aborts the request of a poll that takes too long', async () => {
      fetch.mockResponseOnce(() => new Promise(() => {}));
      const client = workos.featureFlags.createRuntimeClient({
        requestTimeoutMs: 50,
      });
      client.on('error', () => {});

      await jest.advanceTimersByTimeAsync(49);
      const signal = fetch.mock.calls[0][1]?.signal;
      expect(signal?.aborted).toBe(false);

      await jest.advanceTimersByTimeAsync(1);
      expect(signal?.aborted).toBe(true);

      client.close();
    });
  });

  describe('isEnabled', () => {
    it('evaluates flags from the store', async () => {
      const client = createClientAndWait();
      await jest.advanceTimersByTimeAsync(0);
      await client.waitUntilReady();

      expect(client.isEnabled('flag-a')).toBe(true);
      expect(client.isEnabled('flag-b')).toBe(false);
      expect(client.isEnabled('flag-b', { userId: 'user_123' })).toBe(true);
      expect(client.isEnabled('flag-b', { user: { id: 'user_123' } })).toBe(
        true,
      );
      expect(client.isEnabled('unknown')).toBe(false);
      expect(client.isEnabled('unknown', {}, true)).toBe(true);

      client.close();
    });
  });

  describe('getAllFlags', () => {
    it('evaluates all flags', async () => {
      const client = createClientAndWait();
      await jest.advanceTimersByTimeAsync(0);
      await client.waitUntilReady();

      expect(client.getAllFlags()).toEqual({
        'flag-a': true,
        'flag-b': false,
      });

      expect(client.getAllFlags({ userId: 'user_123' })).toEqual({
        'flag-a': true,
        'flag-b': true,
      });

      client.close();
    });
  });

  describe('getFlag', () => {
    it('returns flag configuration', async () => {
      const client = createClientAndWait();
      await jest.advanceTimersByTimeAsync(0);
      await client.waitUntilReady();

      expect(client.getFlag('flag-a')).toEqual(flagA);
      expect(client.getFlag('unknown')).toBeUndefined();

      client.close();
    });
  });

  describe('getStats', () => {
    it('returns accurate stats after polling', async () => {
      const client = createClientAndWait();
      await jest.advanceTimersByTimeAsync(0);
      await client.waitUntilReady();

      const stats = client.getStats();

      expect(stats.pollCount).toBe(1);
      expect(stats.pollErrorCount).toBe(0);
      expect(stats.lastPollAt).toBeInstanceOf(Date);
      expect(stats.lastSuccessfulPollAt).toBeInstanceOf(Date);
      expect(stats.flagCount).toBe(2);
      expect(typeof stats.cacheAge).toBe('number');

      client.close();
    });
  });

  describe('options', () => {
    it.each([NaN, Infinity, -Infinity])(
      'rejects pollingIntervalMs %s before scheduling a poll',
      (pollingIntervalMs) => {
        expect(() =>
          workos.featureFlags.createRuntimeClient({ pollingIntervalMs }),
        ).toThrow('pollingIntervalMs must be a finite number');
        expect(jest.getTimerCount()).toBe(0);
        expect(fetch).not.toHaveBeenCalled();
      },
    );

    it('defaults to a 30-second polling interval with 10% jitter', async () => {
      const client = createClientAndWait();
      await jest.advanceTimersByTimeAsync(0);

      fetchOnce(pollResponse);
      await jest.advanceTimersByTimeAsync(26_999);
      expect(fetch).toHaveBeenCalledTimes(1);
      await jest.advanceTimersByTimeAsync(6_001);
      expect(fetch).toHaveBeenCalledTimes(2);

      client.close();
    });

    it('clamps pollingIntervalMs to minimum of 5000', async () => {
      const client = createClientAndWait({ pollingIntervalMs: 1000 });
      await jest.advanceTimersByTimeAsync(0);

      // Should not fire a second poll at 2s
      fetchOnce(pollResponse);
      await jest.advanceTimersByTimeAsync(2000);
      expect(fetch.mock.calls.length).toBe(1);

      // Should fire by 6s (5000 + jitter)
      await jest.advanceTimersByTimeAsync(4000);
      expect(fetch.mock.calls.length).toBe(2);

      client.close();
    });
  });

  describe('change events', () => {
    it('does not emit change events on first poll', async () => {
      const changes: unknown[] = [];

      const client = createClientAndWait();
      client.on('change', (change) => changes.push(change));

      await jest.advanceTimersByTimeAsync(0);
      await client.waitUntilReady();

      expect(changes).toEqual([]);

      client.close();
    });

    it('emits change events when flags change', async () => {
      const client = createClientAndWait();
      await jest.advanceTimersByTimeAsync(0);
      await client.waitUntilReady();

      const changes: unknown[] = [];
      client.on('change', (change) => changes.push(change));

      const updatedResponse: FlagPollResponse = {
        version: 2,
        flags: { 'flag-a': { ...flagA, enabled: false }, 'flag-b': flagB },
      };

      fetchOnce(updatedResponse);
      await jest.advanceTimersByTimeAsync(35_000);

      expect(changes).toEqual([
        {
          key: 'flag-a',
          previous: flagA,
          current: { ...flagA, enabled: false },
        },
      ]);

      client.close();
    });

    it('emits change when only custom target rules change', async () => {
      const client = createClientAndWait();
      await jest.advanceTimersByTimeAsync(0);
      await client.waitUntilReady();

      const changes: unknown[] = [];
      client.on('change', (change) => changes.push(change));

      const updatedFlagB = {
        ...flagB,
        rules: [
          ...flagB.rules,
          {
            id: 'rule_workspace',
            kind: 'conditions',
            value: true,
            conditions: [
              {
                target_type: 'workspace',
                operator: 'one_of',
                values: ['ws_123'],
              },
            ],
          },
        ],
      };

      fetchOnce({
        version: 2,
        flags: { 'flag-a': flagA, 'flag-b': updatedFlagB },
      });
      await jest.advanceTimersByTimeAsync(35_000);

      expect(changes).toEqual([
        { key: 'flag-b', previous: flagB, current: updatedFlagB },
      ]);

      client.close();
    });

    it('emits change when a flag is removed', async () => {
      const client = createClientAndWait();
      await jest.advanceTimersByTimeAsync(0);
      await client.waitUntilReady();

      const changes: unknown[] = [];
      client.on('change', (change) => changes.push(change));

      // Second poll returns only flag-a
      fetchOnce({ version: 2, flags: { 'flag-a': flagA } });
      await jest.advanceTimersByTimeAsync(35_000);

      expect(changes).toEqual([
        {
          key: 'flag-b',
          previous: flagB,
          current: null,
        },
      ]);

      client.close();
    });
  });

  describe('bootstrap flags', () => {
    it('first poll replaces bootstrap data', async () => {
      const bootstrapFlags: FlagPollResponse = {
        version: 2,
        flags: {
          'bootstrap-flag': {
            slug: 'bootstrap-flag',
            enabled: true,
            default_value: true,
            off_value: false,
            rules: [],
          },
        },
      };

      fetchOnce(pollResponse);
      const client = workos.featureFlags.createRuntimeClient({
        bootstrapFlags,
      });

      // Bootstrap data is available immediately
      expect(client.isEnabled('bootstrap-flag')).toBe(true);
      expect(client.isEnabled('flag-a')).toBe(false);

      // First poll replaces bootstrap data with API response
      await jest.advanceTimersByTimeAsync(0);

      expect(client.isEnabled('bootstrap-flag')).toBe(false);
      expect(client.isEnabled('flag-a')).toBe(true);
      expect(client.getStats().flagCount).toBe(2);

      client.close();
    });
  });

  describe('exponential backoff', () => {
    let randomSpy: jest.SpyInstance;

    beforeEach(() => {
      // Remove jitter for deterministic timing
      randomSpy = jest.spyOn(Math, 'random').mockReturnValue(0.5);
    });

    afterEach(() => {
      randomSpy.mockRestore();
    });

    it('backs off on consecutive errors', async () => {
      // First poll fails
      fetch.mockRejectOnce(new Error('fail 1'));
      const client = workos.featureFlags.createRuntimeClient({
        pollingIntervalMs: 5000,
      });
      client.on('error', () => {});

      await jest.advanceTimersByTimeAsync(0); // first poll fires immediately
      expect(fetch.mock.calls.length).toBe(1);

      // 2nd poll: backoff = max(1s, 5s) = 5s
      fetch.mockRejectOnce(new Error('fail 2'));
      await jest.advanceTimersByTimeAsync(4999);
      expect(fetch.mock.calls.length).toBe(1);
      await jest.advanceTimersByTimeAsync(1);
      expect(fetch.mock.calls.length).toBe(2);

      // 3rd poll: backoff = max(2s, 5s) = 5s
      fetch.mockRejectOnce(new Error('fail 3'));
      await jest.advanceTimersByTimeAsync(5000);
      expect(fetch.mock.calls.length).toBe(3);

      // 4th poll: backoff = max(4s, 5s) = 5s
      fetch.mockRejectOnce(new Error('fail 4'));
      await jest.advanceTimersByTimeAsync(5000);
      expect(fetch.mock.calls.length).toBe(4);

      // 5th poll: backoff = max(8s, 5s) = 8s — backoff exceeds polling interval
      fetch.mockRejectOnce(new Error('fail 5'));
      await jest.advanceTimersByTimeAsync(5000);
      expect(fetch.mock.calls.length).toBe(4); // not yet at 5s
      await jest.advanceTimersByTimeAsync(3000);
      expect(fetch.mock.calls.length).toBe(5); // fires at 8s

      client.close();
    });

    it('resets backoff after successful poll', async () => {
      // First poll fails
      fetch.mockRejectOnce(new Error('fail'));
      const client = workos.featureFlags.createRuntimeClient({
        pollingIntervalMs: 5000,
      });
      client.on('error', () => {});

      await jest.advanceTimersByTimeAsync(0); // first poll fails

      // Second poll succeeds
      fetchOnce(pollResponse);
      await jest.advanceTimersByTimeAsync(5000);
      expect(fetch.mock.calls.length).toBe(2);

      // Third poll should use normal 5s interval (backoff reset)
      fetchOnce(pollResponse);
      await jest.advanceTimersByTimeAsync(4999);
      expect(fetch.mock.calls.length).toBe(2);
      await jest.advanceTimersByTimeAsync(1);
      expect(fetch.mock.calls.length).toBe(3);

      client.close();
    });

    it('caps backoff at 60 seconds', async () => {
      // Use mockReject (persistent) to avoid mock exhaustion issues
      fetch.mockReject(new Error('always fail'));

      const client = workos.featureFlags.createRuntimeClient({
        pollingIntervalMs: 5000,
      });
      client.on('error', () => {});

      // Fire first 7 polls to build up consecutiveErrors to 7
      // Delays: 0, 5s, 5s, 5s, 8s, 16s, 32s
      await jest.advanceTimersByTimeAsync(0); // poll 1 (immediate)
      await jest.advanceTimersByTimeAsync(5000); // poll 2
      await jest.advanceTimersByTimeAsync(5000); // poll 3
      await jest.advanceTimersByTimeAsync(5000); // poll 4
      await jest.advanceTimersByTimeAsync(8000); // poll 5
      await jest.advanceTimersByTimeAsync(16_000); // poll 6
      await jest.advanceTimersByTimeAsync(32_000); // poll 7
      expect(fetch.mock.calls.length).toBe(7);
      expect(client.getStats().pollErrorCount).toBe(7);

      // Next: backoff = min(1s * 2^6, 60s) = 60s (capped, not 64s)
      await jest.advanceTimersByTimeAsync(55_000);
      expect(fetch.mock.calls.length).toBe(7); // not yet at 55s

      await jest.advanceTimersByTimeAsync(6_000);
      expect(fetch.mock.calls.length).toBe(8); // fires by 61s

      client.close();
    });
  });

  describe('error handling', () => {
    it('emits error on poll failure and continues polling', async () => {
      // First poll fails
      fetch.mockRejectOnce(new Error('Network error'));

      const client = workos.featureFlags.createRuntimeClient();

      const errors: unknown[] = [];
      client.on('error', (err) => errors.push(err));

      await jest.advanceTimersByTimeAsync(0);
      expect(errors.length).toBe(1);

      // Continues polling — second poll succeeds
      fetchOnce(pollResponse);
      await jest.advanceTimersByTimeAsync(35_000);

      expect(client.getStats().pollCount).toBe(2);
      expect(client.getStats().pollErrorCount).toBe(1);

      client.close();
    });

    it('rejects waitUntilReady on 401 before initialization', async () => {
      fetchOnce(
        { message: 'Unauthorized' },
        { status: 401, headers: { 'X-Request-ID': 'req_123' } },
      );

      const client = workos.featureFlags.createRuntimeClient();
      client.on('error', () => {});
      client.on('failed', () => {});

      await jest.advanceTimersByTimeAsync(0);

      await expect(client.waitUntilReady()).rejects.toThrow(
        UnauthorizedException,
      );

      client.close();
    });

    it('emits failed and stops polling on 401', async () => {
      fetchOnce(
        { message: 'Unauthorized' },
        { status: 401, headers: { 'X-Request-ID': 'req_123' } },
      );

      const client = workos.featureFlags.createRuntimeClient();

      const errors: unknown[] = [];
      const failures: unknown[] = [];
      client.on('error', (err) => errors.push(err));
      client.on('failed', (err) => failures.push(err));

      await jest.advanceTimersByTimeAsync(0);

      expect(errors.length).toBe(1);
      expect(failures.length).toBe(1);
      expect(failures[0]).toBeInstanceOf(UnauthorizedException);

      // Should not schedule another poll
      fetchOnce(pollResponse);
      await jest.advanceTimersByTimeAsync(60_000);

      expect(fetch.mock.calls.length).toBe(1);

      client.close();
    });

    it('throws on an error event when no listener is attached', () => {
      // With no listener, the emitter must throw (Node semantics) rather than
      // silently drop an 'error' — the behavior eventemitter3 lacked. poll()
      // checks for listeners before emitting; the tests below cover that path.
      const client = workos.featureFlags.createRuntimeClient();

      const boom = new Error('boom');
      expect(() => client.emit('error', boom)).toThrow(boom);

      client.close();
    });

    it('keeps polling when a poll fails with no error listener', async () => {
      const emitWarning = jest
        .spyOn(workos, 'emitWarning')
        .mockImplementation(() => {});
      fetch.mockRejectOnce(new Error('Network error'));

      const client = workos.featureFlags.createRuntimeClient();
      await jest.advanceTimersByTimeAsync(0);

      fetchOnce(pollResponse);
      await jest.advanceTimersByTimeAsync(35_000);

      expect(client.getStats()).toMatchObject({
        pollCount: 2,
        pollErrorCount: 1,
        flagCount: 2,
      });
      expect(client.isEnabled('flag-a')).toBe(true);

      client.close();
      emitWarning.mockRestore();
    });

    it('rejects waitUntilReady and emits failed on 401 with no error listener', async () => {
      const emitWarning = jest
        .spyOn(workos, 'emitWarning')
        .mockImplementation(() => {});
      fetchOnce(
        { message: 'Unauthorized' },
        { status: 401, headers: { 'X-Request-ID': 'req_123' } },
      );

      const client = workos.featureFlags.createRuntimeClient();
      const failures: unknown[] = [];
      client.on('failed', (err) => failures.push(err));
      let readyError: unknown;
      client.waitUntilReady().catch((err) => {
        readyError = err;
      });

      await jest.advanceTimersByTimeAsync(0);

      expect(readyError).toBeInstanceOf(UnauthorizedException);
      expect(failures).toHaveLength(1);
      expect(fetch.mock.calls.length).toBe(1);
      expect(emitWarning).toHaveBeenCalledTimes(1);
      expect(emitWarning).toHaveBeenCalledWith(
        expect.stringContaining('stopped after a 401'),
      );
      expect(emitWarning).not.toHaveBeenCalledWith(
        expect.stringContaining('retrying'),
      );

      client.close();
      emitWarning.mockRestore();
    });

    it('warns once when polls fail with no error listener or logger', async () => {
      const emitWarning = jest
        .spyOn(workos, 'emitWarning')
        .mockImplementation(() => {});
      fetch.mockRejectOnce(new Error('Network error'));
      fetch.mockRejectOnce(new Error('Network error'));

      const client = workos.featureFlags.createRuntimeClient();
      await jest.advanceTimersByTimeAsync(0);
      await jest.advanceTimersByTimeAsync(35_000);

      expect(client.getStats().pollErrorCount).toBe(2);
      expect(emitWarning).toHaveBeenCalledTimes(1);
      expect(emitWarning).toHaveBeenCalledWith(
        expect.stringContaining("no 'error' listener or logger"),
      );

      client.close();
      emitWarning.mockRestore();
    });

    it('warns about a 401 after an earlier unobserved failure', async () => {
      const emitWarning = jest
        .spyOn(workos, 'emitWarning')
        .mockImplementation(() => {});
      fetch.mockRejectOnce(new Error('Network error'));
      fetchOnce(
        { message: 'Unauthorized' },
        { status: 401, headers: { 'X-Request-ID': 'req_123' } },
      );

      const client = workos.featureFlags.createRuntimeClient();
      await jest.advanceTimersByTimeAsync(0);
      await jest.advanceTimersByTimeAsync(35_000);

      expect(emitWarning).toHaveBeenCalledTimes(2);
      expect(emitWarning).toHaveBeenLastCalledWith(
        expect.stringContaining('stopped after a 401'),
      );

      fetchOnce(pollResponse);
      await jest.advanceTimersByTimeAsync(60_000);
      expect(fetch.mock.calls.length).toBe(2);

      client.close();
      emitWarning.mockRestore();
    });

    it('logs instead of warning when a logger is attached', async () => {
      const emitWarning = jest
        .spyOn(workos, 'emitWarning')
        .mockImplementation(() => {});
      const logger = {
        debug: jest.fn(),
        info: jest.fn(),
        warn: jest.fn(),
        error: jest.fn(),
      };
      fetch.mockRejectOnce(new Error('Network error'));

      const client = workos.featureFlags.createRuntimeClient({ logger });
      await jest.advanceTimersByTimeAsync(0);

      expect(logger.error).toHaveBeenCalledWith(
        'Poll failed',
        expect.any(Error),
      );
      expect(emitWarning).not.toHaveBeenCalled();

      client.close();
      emitWarning.mockRestore();
    });
  });
});
