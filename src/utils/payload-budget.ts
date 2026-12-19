// Reserve the full requested body BEFORE sending. Failed/partial attempts are never refunded.
export class PayloadBudget {
  reserved = 0;
  received = 0;
  readonly limit: number;

  constructor(limit: number) {
    if (!Number.isSafeInteger(limit) || limit <= 0) throw new Error('Invalid payload budget.');
    this.limit = limit;
  }

  reserve(bytes: number) {
    if (!Number.isSafeInteger(bytes) || bytes <= 0 || this.reserved + bytes > this.limit) {
      throw new Error('The scan payload budget is exhausted. No further download was started.');
    }
    this.reserved += bytes;
  }

  receive(bytes: number) {
    if (!Number.isSafeInteger(bytes) || bytes < 0 || this.received + bytes > this.reserved) {
      throw new Error('The server exceeded the reserved payload. Scan stopped.');
    }
    this.received += bytes;
  }
}
