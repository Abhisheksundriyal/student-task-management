import { getStore } from "@netlify/blobs";

// A missing workspace returns 404. Consume that response before the Blobs
// client tries to cancel a stream shared with the Next.js fetch cache.
export const storageFetch: typeof fetch = async (url, init) => {
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (response.status !== 404) return response;
  await response.arrayBuffer();
  return new Response(null, { status: 404, headers: response.headers });
};

export function blobStore(name: string) {
  return getStore({ name, consistency: "strong", fetch: storageFetch });
}
