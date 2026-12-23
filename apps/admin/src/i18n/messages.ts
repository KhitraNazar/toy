import uk from '../../messages/uk.json';

export type Messages = typeof uk;

/** Loads the message catalog of the CMS. The CMS is Ukrainian only (ADR-0011), so this is `messages/uk.json`. */
export function loadMessages(): Promise<Messages> {
  return Promise.resolve(uk);
}
