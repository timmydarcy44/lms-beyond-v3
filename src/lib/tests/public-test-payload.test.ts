import { describe, expect, it } from "vitest";
import { publicTestPayload } from "./normalize-test-questions";

describe("publicTestPayload", () => {
  it("strips correct answers", () => {
    const out = publicTestPayload(
      { id: "t1", answers: { q: 1 }, correct_answers: ["a"] },
      [{ id: "q1", title: "Q", type: "single", correct_answer: "a", options: [{ value: "a", label: "A" }] }],
    );
    expect(out.answers).toBeUndefined();
    expect(out.correct_answers).toBeUndefined();
    expect((out.questions as { correct_answer?: unknown }[])[0].correct_answer).toBeUndefined();
  });
});
