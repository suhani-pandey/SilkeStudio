import { afterEach, describe, expect, it, vi } from "vitest";
import { siteUrl } from "@/lib/business-info";

afterEach(() => vi.unstubAllEnvs());

describe("siteUrl", () => {
  it("is the studio's own domain on the live site", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    expect(siteUrl()).toBe("https://www.thesilkestudio.com");
  });

  it("can be set to another address, without a trailing slash", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://preview.example.com/");
    expect(siteUrl()).toBe("https://preview.example.com");
  });
});
