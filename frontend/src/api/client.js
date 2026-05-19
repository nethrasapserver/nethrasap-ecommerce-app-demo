/* Toggle wrapper for the API surface.
 *
 *   VITE_MOCK_MODE=1  →  api is the localStorage-backed mock-adapter.
 *   VITE_MOCK_MODE=0  →  api is the real fetch-based FastAPI client.
 *
 * Consumers (api/hooks.ts) import `api` from here, never directly from
 * lib/api. Flipping the env var is the entire toggle.
 */

import { api as realApi, setToken as realSetToken } from "@/lib/api";
import { mockApi } from "@/api/mock-adapter";

export const isMock = import.meta.env.VITE_MOCK_MODE === "1";

export const api = isMock ? mockApi : realApi;

/** Re-export setToken so hooks.ts can stay backend-agnostic. */
export function setToken(token) {
  realSetToken(token); // both modes write to localStorage["nethrasap.token"]
}
