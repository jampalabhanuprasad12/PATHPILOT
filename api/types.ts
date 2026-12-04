/**
 * Minimal structural types for the Vercel Node runtime.
 *
 * Keeping these local lets the project drop the heavy `@vercel/node` dev
 * dependency (and its transitive advisories) while still typechecking the
 * serverless handler. Vercel supplies the real request/response objects.
 */
export interface ApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

export interface ApiResponse {
  setHeader(name: string, value: string | number): void;
  status(code: number): ApiResponse;
  json(body: unknown): void;
}
