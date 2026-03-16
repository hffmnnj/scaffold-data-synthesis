import { buildAuthorizationUrl } from "@/lib/auth/openai-oauth";
import {
  generateCodeChallenge,
  generateCodeVerifier,
  generateState,
} from "@/lib/auth/pkce";
import { getTokenStorage } from "@/lib/storage/storage-factory";

function getRedirectUri(): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return `${appUrl.replace(/\/$/, "")}/api/auth/openai/callback`;
}

export async function GET(request: Request): Promise<Response> {
  void request;

  const clientId = process.env.OPENAI_OAUTH_CLIENT_ID;
  if (!clientId) {
    return Response.json(
      { error: "OPENAI_OAUTH_CLIENT_ID is not configured" },
      { status: 400 },
    );
  }

  const verifier = generateCodeVerifier();
  const challenge = generateCodeChallenge(verifier);
  const state = generateState();
  const redirectUri = getRedirectUri();

  const storage = await getTokenStorage();
  await storage.set("scaffold.auth.openai", "pkce-verifier", verifier);
  await storage.set("scaffold.auth.openai", "oauth-state", state);

  const authUrl = buildAuthorizationUrl({
    clientId,
    redirectUri,
    codeChallenge: challenge,
    state,
  });

  return Response.redirect(authUrl);
}
