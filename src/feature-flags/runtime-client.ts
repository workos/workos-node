import { EventEmitter } from './event-emitter';
import { WorkOS } from '../workos';
import { UnauthorizedException } from '../common/exceptions';
import { InMemoryStore } from './in-memory-store';
import { Evaluator } from './evaluator';
import { parseFlagPollResponse } from './payload';
import {
  EvaluationContext,
  FlagChange,
  FlagPollEntry,
  FlagPollResponse,
  RuntimeClientOptions,
  RuntimeClientLogger,
  RuntimeClientStats,
} from './interfaces';

interface RuntimeClientEvents {
  change: [FlagChange];
  error: [Error];
  failed: [Error];
}

const DEFAULT_POLLING_INTERVAL_MS = 30_000;
const MIN_POLLING_INTERVAL_MS = 5_000;
const MIN_DELAY_MS = 1_000;
const DEFAULT_REQUEST_TIMEOUT_MS = 10_000;
const JITTER_FACTOR = 0.1;
const INITIAL_RETRY_MS = 1_000;
const MAX_RETRY_MS = 60_000;
const BACKOFF_MULTIPLIER = 2;

export class FeatureFlagsRuntimeClient extends EventEmitter<RuntimeClientEvents> {
  private readonly store: InMemoryStore;
  private readonly evaluator: Evaluator;
  private readonly pollingIntervalMs: number;
  private readonly requestTimeoutMs: number;
  private readonly logger?: RuntimeClientLogger;

  private closed = false;
  private initialized = false;
  private consecutiveErrors = 0;
  private warnedUnobservedError = false;
  private pollTimer: ReturnType<typeof setTimeout> | null = null;
  private pollAbortController: AbortController | null = null;

  private readyResolve: (() => void) | null = null;
  private readyReject: ((err: Error) => void) | null = null;
  private readyPromise: Promise<void>;

  private stats: RuntimeClientStats = {
    pollCount: 0,
    pollErrorCount: 0,
    lastPollAt: null,
    lastSuccessfulPollAt: null,
    cacheAge: null,
    flagCount: 0,
  };

  constructor(
    private readonly workos: WorkOS,
    options: RuntimeClientOptions = {},
  ) {
    super();

    const pollingIntervalMs =
      options.pollingIntervalMs ?? DEFAULT_POLLING_INTERVAL_MS;
    if (!Number.isFinite(pollingIntervalMs)) {
      throw new RangeError('pollingIntervalMs must be a finite number');
    }
    this.pollingIntervalMs = Math.max(
      MIN_POLLING_INTERVAL_MS,
      pollingIntervalMs,
    );
    this.requestTimeoutMs =
      options.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
    this.logger = options.logger;

    this.store = new InMemoryStore();
    this.evaluator = new Evaluator(this.store, this.logger);

    this.readyPromise = new Promise<void>((resolve, reject) => {
      this.readyResolve = resolve;
      this.readyReject = reject;
    });
    // Prevent unhandled rejection if no one awaits waitUntilReady
    this.readyPromise.catch(() => {});

    if (options.bootstrapFlags !== undefined) {
      const bootstrap = parseFlagPollResponse(options.bootstrapFlags);
      if (bootstrap) {
        this.store.swap(bootstrap.flags);
      } else {
        this.logger?.warn(
          'Ignoring bootstrapFlags: expected a v2 flag payload ({ version: 2, flags }). Flags will load on the first successful poll.',
        );
      }
      this.stats.flagCount = this.store.size;
      this.resolveReady();
    }

    // Defer first poll so callers can attach event listeners after construction
    setTimeout(() => this.poll(), 0);
  }

  async waitUntilReady(options?: { timeoutMs?: number }): Promise<void> {
    if (!options?.timeoutMs) {
      return this.readyPromise;
    }

    let timeoutId: ReturnType<typeof setTimeout>;

    const timeoutPromise = new Promise<void>((_, reject) => {
      timeoutId = setTimeout(
        () => reject(new Error('waitUntilReady timed out')),
        options.timeoutMs,
      );
    });
    // Prevent unhandled rejection when race settles via readyPromise
    timeoutPromise.catch(() => {});

    return Promise.race([this.readyPromise, timeoutPromise]).finally(() => {
      clearTimeout(timeoutId);
    });
  }

  close(): void {
    this.closed = true;
    this.pollAbortController?.abort();
    if (this.pollTimer) {
      clearTimeout(this.pollTimer);
      this.pollTimer = null;
    }
    this.removeAllListeners();
  }

  isEnabled(
    flagKey: string,
    context?: EvaluationContext,
    defaultValue?: boolean,
  ): boolean {
    return this.evaluator.isEnabled(flagKey, context, defaultValue);
  }

  getAllFlags(context?: EvaluationContext): Record<string, boolean> {
    return this.evaluator.getAllFlags(context);
  }

  getFlag(flagKey: string): FlagPollEntry | undefined {
    return this.store.get(flagKey);
  }

  getStats(): RuntimeClientStats {
    return {
      ...this.stats,
      cacheAge: this.stats.lastSuccessfulPollAt
        ? Date.now() - this.stats.lastSuccessfulPollAt.getTime()
        : null,
    };
  }

  private resolveReady(): void {
    if (this.readyResolve) {
      this.readyResolve();
      this.readyResolve = null;
    }
  }

  private async poll(): Promise<void> {
    if (this.closed) {
      return;
    }

    const previousFlags = this.store.getAll();

    try {
      this.stats.pollCount++;
      this.stats.lastPollAt = new Date();

      const data = parseFlagPollResponse(await this.fetchWithTimeout());
      if (!data) {
        throw new Error(
          "Feature flag poll returned a payload this SDK can't read; keeping the last good flags",
        );
      }

      this.store.swap(data.flags);
      this.stats.lastSuccessfulPollAt = new Date();
      this.stats.flagCount = this.store.size;
      this.consecutiveErrors = 0;

      if (this.initialized) {
        this.emitChanges(previousFlags, data.flags);
      }
      this.initialized = true;
      this.resolveReady();

      this.logger?.debug('Poll successful', { flagCount: this.store.size });
    } catch (error) {
      if (this.closed) return;

      const err = error instanceof Error ? error : new Error(String(error));

      this.consecutiveErrors++;
      this.stats.pollErrorCount++;
      // A background poll has no caller to throw to. Emitting 'error' with no
      // listener throws, which would skip the retry below and surface as an
      // unhandled rejection, so an unobserved failure is reported instead.
      if (this.listenerCount('error') > 0) {
        this.emit('error', err);
      } else if (!this.logger) {
        if (err instanceof UnauthorizedException) {
          this.workos.emitWarning(
            `Feature flag sync stopped after a 401 and no 'error' listener or logger is attached; keeping the last good flags. Recreate the client with a valid API key to resume. ${err.message}`,
          );
        } else if (!this.warnedUnobservedError) {
          this.warnedUnobservedError = true;
          this.workos.emitWarning(
            `Feature flag sync failed and no 'error' listener or logger is attached; keeping the last good flags and retrying. ${err.message}`,
          );
        }
      }
      this.logger?.error('Poll failed', err);

      if (err instanceof UnauthorizedException) {
        this.emit('failed', err);
        if (!this.initialized && this.readyReject) {
          this.readyReject(err);
          this.readyReject = null;
        }
        return;
      }
    }

    this.scheduleNextPoll();
  }

  private async fetchWithTimeout(): Promise<unknown> {
    this.pollAbortController = new AbortController();
    const { signal } = this.pollAbortController;

    const timeoutId = setTimeout(() => {
      this.pollAbortController?.abort(new Error('Request timed out'));
    }, this.requestTimeoutMs);

    const fetchPromise = this.workos
      .get<unknown>('/sdk/feature-flags?payload_version=2', { signal })
      .then(({ data }) => data);

    // Settles the poll as soon as it is aborted, even while the HTTP client
    // is between retries.
    const abortPromise = new Promise<never>((_, reject) => {
      if (signal.aborted) {
        reject(signal.reason);
        return;
      }
      signal.addEventListener('abort', () => reject(signal.reason), {
        once: true,
      });
    });

    return Promise.race([fetchPromise, abortPromise]).finally(() => {
      clearTimeout(timeoutId);
    });
  }

  private scheduleNextPoll(): void {
    if (this.closed) {
      return;
    }

    let baseDelay = this.pollingIntervalMs;

    if (this.consecutiveErrors > 0) {
      const backoff = Math.min(
        INITIAL_RETRY_MS *
          Math.pow(BACKOFF_MULTIPLIER, this.consecutiveErrors - 1),
        MAX_RETRY_MS,
      );
      baseDelay = Math.max(baseDelay, backoff);
    }

    const jitter = 1 + (Math.random() * 2 - 1) * JITTER_FACTOR;
    const delay = Math.max(MIN_DELAY_MS, baseDelay * jitter);

    this.pollTimer = setTimeout(() => this.poll(), delay);
  }

  private emitChanges(
    previous: FlagPollResponse['flags'],
    current: FlagPollResponse['flags'],
  ): void {
    if (!previous || !current) {
      return;
    }

    const allKeys = new Set([
      ...Object.keys(previous),
      ...Object.keys(current),
    ]);

    for (const key of allKeys) {
      const prev = Object.hasOwn(previous, key) ? previous[key] : undefined;
      const curr = Object.hasOwn(current, key) ? current[key] : undefined;

      if (this.hasEntryChanged(prev, curr)) {
        this.emit('change', {
          key,
          previous: prev ?? null,
          current: curr ?? null,
        });
      }
    }
  }

  private hasEntryChanged(
    a: FlagPollEntry | undefined,
    b: FlagPollEntry | undefined,
  ): boolean {
    if (!a || !b) return a !== b;

    // Rule order determines precedence. Condition and membership order do not.
    const signature = (entry: FlagPollEntry): string =>
      JSON.stringify([
        entry.enabled,
        entry.default_value,
        entry.off_value,
        entry.rules.map((rule) => [
          rule.id,
          rule.kind,
          rule.value,
          rule.conditions
            ?.map((condition) =>
              JSON.stringify([
                condition.operator,
                condition.target_type,
                Array.isArray(condition.values)
                  ? [...new Set(condition.values)].sort()
                  : condition.values,
              ]),
            )
            .sort(),
        ]),
      ]);
    return signature(a) !== signature(b);
  }
}
