const apiBaseUrl = import.meta.env.VITE_API_URL ?? "http://localhost:3000/api";

export class ApiError extends Error {
  constructor(
    public readonly body: {
      message: string;
      errors?: Array<{ field: string; message: string }>;
    },
  ) {
    super(body.message);
  }
}

export async function apiRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const body = (await response.json()) as T;
  if (response.status === 401 && init?.headers) {
    const headers = new Headers(init.headers);
    if (headers.has("Authorization"))
      window.dispatchEvent(new Event("tixora:unauthorized"));
  }
  if (!response.ok)
    throw new ApiError(
      body as {
        message: string;
        errors?: Array<{ field: string; message: string }>;
      },
    );
  return body;
}
