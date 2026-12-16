import { WebhookEventValidationException } from '../exceptions/webhook-event-validation.exception';
import type { Event } from '../interfaces';

/**
 * Validate a deserialized webhook event at the boundary.
 *
 * The signature proves the origin of the payload, not its shape. A
 * timestamp field that arrives with an unparseable value deserializes to
 * an Invalid Date and would otherwise surface as a runtime error deep
 * inside application code, naming neither the webhook nor the field.
 * Fail here instead, with the event type and the failing field named.
 *
 * Missing-field checks are deliberately not done generically: several
 * declared-required fields (for example `email` and `customAttributes`
 * on directory users) are absent from real payloads, so only checks that
 * cannot false-positive on a well-formed payload belong here. Serializer
 * failures from wrongly-shaped nested data are wrapped by the caller.
 */
export function validateWebhookEvent(event: Event): Event {
  assertValidDates(event.event, event, '');
  return event;
}

function assertValidDates(
  eventType: string,
  value: unknown,
  path: string,
  seen: WeakSet<object> = new WeakSet(),
): void {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw new WebhookEventValidationException(
        eventType,
        path,
        'expected a valid timestamp',
      );
    }
    return;
  }
  if (typeof value === 'object' && value !== null) {
    // Guard against reference cycles in the deserialized graph.
    if (seen.has(value)) {
      return;
    }
    seen.add(value);
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      assertValidDates(eventType, item, `${path}[${index}]`, seen),
    );
    return;
  }
  if (typeof value === 'object' && value !== null) {
    for (const [key, entry] of Object.entries(value)) {
      assertValidDates(eventType, entry, path ? `${path}.${key}` : key, seen);
    }
  }
}
