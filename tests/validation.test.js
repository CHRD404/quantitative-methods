const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const context = {};
vm.runInNewContext(
  fs.readFileSync(path.join(__dirname, "..", "js", "solver", "validation.js"), "utf8"),
  context,
  { filename: "validation.js" }
);

test("parses comma-separated coefficients", () => {
  assert.deepEqual(Array.from(context.parseCoefficients("3, 5", "Objective")), [3, 5]);
  assert.deepEqual(Array.from(context.parseObjectiveFunction("3, 5", "Objective")), [3, 5]);
});

test("parses objective expressions using numbered variables", () => {
  assert.deepEqual(Array.from(context.parseObjectiveFunction("3x1 + 5x2", "Objective")), [3, 5]);
  assert.deepEqual(Array.from(context.parseObjectiveFunction("1/2x1 - x3", "Objective")), [0.5, 0, -1]);
});

test("rejects malformed objective expressions", () => {
  assert.throws(() => context.parseObjectiveFunction("3x1 + nope", "Objective"), /terms such as 3x1/i);
  assert.throws(() => context.parseObjectiveFunction("1/0x1", "Objective"), /zero denominator/i);
});

test("rejects invalid coefficients", () => {
  assert.throws(() => context.parseCoefficients("3, nope", "Objective"), /invalid number/i);
  assert.throws(() => context.parseCoefficients("3, ", "Objective"), /comma-separated/i);
});

test("validates a two-variable model", () => {
  assert.doesNotThrow(() => context.validateProblem([3, 5], [
    { coeffs: [2, 1], relation: "<=", rhs: 8 }
  ]));
});

test("rejects a constraint with a mismatched coefficient count", () => {
  assert.throws(() => context.validateProblem([3, 5], [
    { coeffs: [2], relation: "<=", rhs: 8 }
  ]), /must have 2 coefficients/i);
});
