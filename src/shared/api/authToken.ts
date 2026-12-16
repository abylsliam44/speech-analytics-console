/**
 * Inversion of control for the auth token.
 *
 * shared/ must not know about the auth feature, yet the HTTP client needs the token.
 * The app layer registers a provider at start-up (see app/store/store.ts) - the same
 * idea as injecting a token service in Angular, expressed with a plain function.
 */
type TokenProvider = () => string | null;

let provider: TokenProvider = () => null;

export function registerTokenProvider(next: TokenProvider): void {
  provider = next;
}

export function getAuthToken(): string | null {
  return provider();
}
