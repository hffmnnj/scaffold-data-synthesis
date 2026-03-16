import { prisma } from "@/lib/db/client";
import { exchangeCodeForTokens } from "@/lib/auth/openai-oauth";
import { getTokenStorage } from "@/lib/storage/storage-factory";

function appUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(
    /\/$/,
    "",
  );
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code");

  if (!state || !code) {
    return Response.redirect(`${appUrl()}/dashboard/providers?openai=oauth-error`);
  }

  const clientId = process.env.OPENAI_OAUTH_CLIENT_ID;
  if (!clientId) {
    return Response.redirect(`${appUrl()}/dashboard/providers?openai=oauth-error`);
  }

  const storage = await getTokenStorage();
  const expectedState = await storage.get("scaffold.auth.openai", "oauth-state");
  const verifier = await storage.get("scaffold.auth.openai", "pkce-verifier");

  if (!expectedState || !verifier || expectedState !== state) {
    return Response.redirect(`${appUrl()}/dashboard/providers?openai=oauth-invalid-state`);
  }

  try {
    const tokens = await exchangeCodeForTokens({
      code,
      codeVerifier: verifier,
      redirectUri: `${appUrl()}/api/auth/openai/callback`,
      clientId,
    });

    await storage.set("scaffold.providers.openai", "access-token", tokens.accessToken);
    if (tokens.refreshToken) {
      await storage.set("scaffold.providers.openai", "refresh-token", tokens.refreshToken);
    }

    const existing = await prisma.provider.findFirst({ where: { type: "openai" } });
    if (existing) {
      await prisma.provider.update({
        where: { id: existing.id },
        data: { status: "connected", name: "OpenAI" },
      });
    } else {
      await prisma.provider.create({
        data: {
          type: "openai",
          name: "OpenAI",
          status: "connected",
        },
      });
    }

    await storage.delete("scaffold.auth.openai", "oauth-state");
    await storage.delete("scaffold.auth.openai", "pkce-verifier");

    return Response.redirect(`${appUrl()}/dashboard/providers?openai=oauth-connected`);
  } catch {
    return Response.redirect(`${appUrl()}/dashboard/providers?openai=oauth-error`);
  }
}
