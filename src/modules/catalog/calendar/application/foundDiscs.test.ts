import { describe, expect, it } from "vitest";
import { isFoundDisc } from "./foundDiscs";

describe("isFoundDisc", () => {
  it("treats discs with a cover as found", () => {
    expect(isFoundDisc({ image: "https://example.com/cover.jpg" })).toBe(true);
  });

  it.each([null, undefined, ""])("treats discs without a cover (%s) as under review", (image) => {
    expect(isFoundDisc({ image })).toBe(false);
  });
});
