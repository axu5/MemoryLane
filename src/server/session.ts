import { auth } from "@/src/auth/auth";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  image?: string | null;
}

/**
 * Returns the signed-in user for an API request, or a 401 Response to return early.
 * Usage: `const user = await requireUser(request); if (user instanceof Response) return user;`
 */
export async function requireUser(request: Request): Promise<SessionUser | Response> {
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session) {
    return Response.json({ error: "Google sign-in is required" }, { status: 401 });
  }

  return session.user as SessionUser;
}
