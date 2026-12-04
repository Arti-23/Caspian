import "server-only";

import { createMediaStorage } from "./storage";

const mediaTypes: Record<string, string> = {
  jpg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4",
};

export const isMediaId = (id: string) => /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/iu.test(id);

export function hasSameMediaOrigin(request: Request): boolean {
  const header = request.headers.get("origin");
  if (!header) return false;
  try {
    const origin = new URL(header);
    const local = origin.hostname === "127.0.0.1" || origin.hostname === "localhost" || origin.hostname === "[::1]";
    return origin.origin === header && origin.host === request.headers.get("host") &&
      (origin.protocol === "https:" || (local && origin.protocol === "http:"));
  } catch {
    return false;
  }
}

export async function mediaResponse(loadName: () => Promise<string | undefined>) {
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  const storage = createMediaStorage();
  if (!storage) return new Response(null, { status: 503, headers });
  const name = await loadName();
  const extension = name?.split(".").at(-1);
  const type = extension && Object.hasOwn(mediaTypes, extension) ? mediaTypes[extension] : undefined;
  if (!name || !type) return new Response(null, { status: 404, headers });
  const { data, error } = await storage.download(name);
  if (error || !data || await loadName() !== name) return new Response(null, { status: 404, headers });
  return new Response(data, { headers: { ...headers, "Content-Type": type, "Content-Security-Policy": "sandbox" } });
}
