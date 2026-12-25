import { describe, expect, it } from "vitest";
import {
  formatCount,
  formatRepositoryCount,
  formatStarCount,
} from "./format";

describe("format", () => {
  it("formats integers with en-US grouping and guards non-finite values", () => {
    expect(formatCount(0)).toBe("0");
    expect(formatCount(1)).toBe("1");
    expect(formatCount(11)).toBe("11");
    expect(formatCount(1250)).toBe("1,250");
    expect(formatCount(Number.NaN)).toBe("0");
    expect(formatCount(-4)).toBe("0");
  });

  it("pluralizes star counts with Intl.PluralRules", () => {
    expect(formatStarCount(0)).toBe("0 stars");
    expect(formatStarCount(1)).toBe("1 star");
    expect(formatStarCount(2)).toBe("2 stars");
    expect(formatStarCount(1250)).toBe("1,250 stars");
  });

  it("pluralizes repository counts with Intl.PluralRules", () => {
    expect(formatRepositoryCount(0)).toBe("0 repositories");
    expect(formatRepositoryCount(1)).toBe("1 repository");
    expect(formatRepositoryCount(2)).toBe("2 repositories");
    expect(formatRepositoryCount(11)).toBe("11 repositories");
    expect(formatRepositoryCount(1250)).toBe("1,250 repositories");
  });
});
