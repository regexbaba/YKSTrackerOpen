import test from "node:test";
import assert from "node:assert/strict";
import topics from "../src/topics.json" with { type: "json" };
import translations from "../src/en.json" with { type: "json" };
test("All study topics have English names", () => {
  for (const topic of topics) assert.ok(translations[topic.name], topic.name);
});
test("No duplicate or unseen topics", () => {
  assert.equal(
    new Set(topics.map((t) => [t.exam, t.subject, t.name].join("/"))).size,
    topics.length,
  );
  for (const t of topics) {
    assert.equal(t.counts.length, 9);
    assert.ok(t.counts.every((n) => Number.isInteger(n) && n >= 0));
    assert.ok(t.counts.some(Boolean));
  }
});
for (const [exam, n] of [
  ["TYT", 120],
  ["AYT", 160],
])
  test(exam + " annual counts", () => {
    for (let y = 0; y < 9; y++)
      assert.equal(
        topics
          .filter((t) => t.exam === exam)
          .reduce((sum, t) => sum + t.counts[y], 0),
        n,
      );
  });
import lessons from "../src/lessons.json" with { type: "json" };

test("Every topic has a lesson and a valid video reference", () => {
  for (const { name } of topics) {
    const item = lessons[name];
    assert.ok(item?.text.length > 55, name);
    assert.ok(item.videos?.length, name);
    const ids = new Set();
    for (const v of item.videos) {
      assert.match(v.id, /^[a-zA-Z0-9_-]{11}$/);
      assert.ok(!ids.has(v.id), name);
      ids.add(v.id);
      if (v.url)
        assert.equal(new URL(v.url).origin, "https://ogmmateryal.eba.gov.tr");
    }
  }
});
