import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { fromIndianDigits, istDateKey, istParts, istTime, toIndianDigits, useMounted } from "../indian";

describe("Indian digits", () => {
  it("writes digits in each script and leaves other characters", () => {
    expect(toIndianDigits("12:05", "te")).toBe("౧౨:౦౫");
    expect(toIndianDigits(2026, "hi")).toBe("२०२६");
    expect(toIndianDigits("₹ 45", "ta")).toBe("₹ ௪௫");
    expect(toIndianDigits("9", "kn")).toBe("೯");
    expect(toIndianDigits("10", "ml")).toBe("൧൦");
    expect(toIndianDigits("3", "bn")).toBe("৩");
    expect(toIndianDigits("123", "en")).toBe("123");
  });

  it("reads any Indian digits back", () => {
    for (const lang of ["te", "hi", "ta", "kn", "ml", "bn"] as const) {
      expect(fromIndianDigits(toIndianDigits("0123456789", lang))).toBe("0123456789");
    }
    expect(fromIndianDigits("పాఠం ౧౨")).toBe("పాఠం 12");
  });
});

describe("India time (IST)", () => {
  // 2026-12-07 20:00 UTC = 2026-12-08 01:30 in India: the date is already the next day there
  const late = new Date(Date.UTC(2026, 11, 7, 20, 0, 0));

  it("gives India's date and time whatever the computer's time zone", () => {
    expect(istParts(late)).toEqual({ year: 2026, month: 12, day: 8, hours: 1, minutes: 30, seconds: 0, weekday: 2 });
    expect(istDateKey(late)).toBe("2026-12-08");
    expect(istTime(late)).toBe("1:30 AM");
    expect(istTime(late, { h24: true })).toBe("01:30");
    expect(istTime(new Date(Date.UTC(2026, 0, 1, 10, 5)))).toBe("3:35 PM");
  });
});

describe("useMounted", () => {
  it("is false on the server", () => {
    function Probe() {
      return <span>{useMounted() ? "browser" : "server"}</span>;
    }
    expect(renderToString(<Probe />)).toContain("server");
  });
});
