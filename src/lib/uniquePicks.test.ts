import { describe, expect, it } from "vitest";
import { pickUniquePosters } from "./uniquePicks";

const m = (id: number) => ({ id, poster_path: `/p${id}.jpg` });

describe("pickUniquePosters", () => {
  it("never shows the same title in two genres", () => {
    const action = [m(1), m(2), m(3), m(4), m(5)];
    const adventure = [m(1), m(2), m(6), m(7), m(8), m(9)];
    const [a, b] = pickUniquePosters([action, adventure], 4);
    expect(a).toEqual(["/p1.jpg", "/p2.jpg", "/p3.jpg", "/p4.jpg"]);
    expect(b).toEqual(["/p6.jpg", "/p7.jpg", "/p8.jpg", "/p9.jpg"]);
  });

  it("skips titles without a poster and returns fewer when it runs out", () => {
    const [a] = pickUniquePosters([[{ id: 1, poster_path: null }, m(2)]], 4);
    expect(a).toEqual(["/p2.jpg"]);
  });
});
