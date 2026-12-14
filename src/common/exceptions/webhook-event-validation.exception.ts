export class WebhookEventValidationException extends Error {
  readonly name = 'WebhookEventValidationException';
  readonly eventType: string;
  readonly field?: string;

  constructor(eventType: string, field?: string, detail?: string) {
    super(
      `Webhook event "${eventType}" failed payload validation` +
        (field ? ` at field "${field}"` : '') +
        (detail ? `: ${detail}` : ''),
    );
    this.eventType = eventType;
    this.field = field;
  }
}
