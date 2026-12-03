import { describe, expect, it } from "vitest";
import type { TopRankedDisc } from "../../types/topDiscs";
import { flagUrl, shareImageHeight, shareScore } from "./renderTopDiscsShareImage";

describe("renderTopDiscsShareImage helpers", () => {
  it("grows vertically with the list below the podium and stops at 11 discs", () => {
    expect(shareImageHeight(3)).toBeLessThan(shareImageHeight(4));
    expect(shareImageHeight(11)).toBe(shareImageHeight(20));
    expect(shareImageHeight(1)).toBe(shareImageHeight(3));
  });

  it("shows the average with two decimals, or a dash for unrated discs", () => {
    expect(shareScore({ averageRate: 8.5 } as TopRankedDisc)).toBe("8.50");
    expect(shareScore({ averageRate: null } as TopRankedDisc)).toBe("—");
  });

  it("uses the same flags as the disc card", () => {
    expect(flagUrl("ES")).toBe("https://flagcdn.com/w80/es.png");
    expect(flagUrl("int")).toBe("/int.svg");
    expect(flagUrl(null)).toBe("");
  });
});
