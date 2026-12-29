import { OverflowHeight } from "./overflow-height";

describe("OverflowHeight", () => {
  it("rejects zero", () => {
    expect(() => new OverflowHeight(0)).toThrow();
  });

  it("rejects negative values", () => {
    expect(() => new OverflowHeight(-1)).toThrow();
  });

  it("rejects NaN and Infinity", () => {
    expect(() => new OverflowHeight(NaN)).toThrow();
    expect(() => new OverflowHeight(Infinity)).toThrow();
  });

  it("accepts positive values", () => {
    expect(new OverflowHeight(2).value).toBe(2);
  });

  describe("toPercentage", () => {
    const height = new OverflowHeight(2);

    it("0.4 meters -> 20%", () => {
      expect(height.toPercentage(0.4)).toBeCloseTo(20);
    });

    it("1.6 meters -> 80%", () => {
      expect(height.toPercentage(1.6)).toBeCloseTo(80);
    });
  });
});
