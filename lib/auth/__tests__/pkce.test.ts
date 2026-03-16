import {
  generateCodeChallenge,
  generateCodeVerifier,
  generateState,
} from "@/lib/auth/pkce";

describe("pkce utilities", () => {
  it("generates verifier with URL-safe characters", () => {
    const verifier = generateCodeVerifier();
    expect(verifier.length).toBeGreaterThanOrEqual(43);
    expect(verifier).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("generates deterministic challenge for same verifier", () => {
    const verifier = "test-verifier";
    const first = generateCodeChallenge(verifier);
    const second = generateCodeChallenge(verifier);
    expect(first).toBe(second);
    expect(first).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("generates random state", () => {
    const stateA = generateState();
    const stateB = generateState();

    expect(stateA).toHaveLength(32);
    expect(stateB).toHaveLength(32);
    expect(stateA).not.toBe(stateB);
  });
});
