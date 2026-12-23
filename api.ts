const API_BASE =
  (typeof process !== "undefined" && process.env.EXPO_PUBLIC_API_BASE_URL) || "http://localhost:8080";

export async function api<T>(path: string, session: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${session}`);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  } catch {
    throw new Error("Impossible de joindre le service. Vérifiez votre connexion.");
  }
  if (!response.ok) {
    let message = "La requête a échoué.";
    try {
      const body = (await response.json()) as { message?: string };
      if (body.message) message = body.message;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}
