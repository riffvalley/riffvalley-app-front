// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { applyEnvironmentBranding, BETA_DOCUMENT_TITLE, BETA_FAVICON_HREF } from "./environmentBranding";

const PROD_FAVICON = "/favicon-rv-3.ico";

describe("applyEnvironmentBranding", () => {
  beforeEach(() => {
    document.head.innerHTML = `<link rel="icon" type="image/x-icon" href="${PROD_FAVICON}" />`;
    document.title = "Riff Valley app";
  });

  const iconHref = () => document.querySelector('link[rel="icon"]')?.getAttribute("href");

  it("uses the black favicon and the Beta title in the beta environment", () => {
    applyEnvironmentBranding(document, "beta");
    expect(document.title).toBe(BETA_DOCUMENT_TITLE);
    expect(document.title).toBe("Riff Valley app Beta");
    expect(iconHref()).toBe(BETA_FAVICON_HREF);
    expect(document.querySelector('link[rel="icon"]')?.getAttribute("type")).toBe("image/png");
  });

  it.each(["production", "", undefined])("keeps the production favicon and title for %s", (env) => {
    applyEnvironmentBranding(document, env);
    expect(document.title).toBe("Riff Valley app");
    expect(iconHref()).toBe(PROD_FAVICON);
  });
});
