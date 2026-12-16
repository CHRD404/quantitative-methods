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

test("accepts flexible objective answer formats", () => {
  assert.deepEqual(Array.from(context.parseObjectiveFunction("Z = 3/2*x1 + 6/5 x2", "Objective")), [1.5, 1.2]);
  assert.deepEqual(Array.from(context.parseObjectiveFunction("Maximize Z = 3x + 5y", "Objective")), [3, 5]);
  assert.deepEqual(Array.from(context.parseObjectiveFunction("-x1 + 2*x2", "Objective")), [-1, 2]);
});

test("accepts expression-based constraint coefficients", () => {
  assert.deepEqual(Array.from(context.parseCoefficients("1/2x1 + 3/4x2", "Constraint")), [0.5, 0.75]);
});

test("accepts whole-number and decimal objective and constraint expressions", () => {
  assert.deepEqual(Array.from(context.parseObjectiveFunction("6x + 4y", "Objective")), [6, 4]);
  assert.deepEqual(Array.from(context.parseObjectiveFunction("6.25x + 4.5y", "Objective")), [6.25, 4.5]);
  assert.deepEqual(Array.from(context.parseCoefficients("5x + 3y", "Constraint")), [5, 3]);
  assert.deepEqual(Array.from(context.parseCoefficients("3.5x + 4.25y", "Constraint")), [3.5, 4.25]);
  assert.equal(context.parseNumericValue("200", "RHS"), 200);
  assert.equal(context.parseNumericValue("100.5", "RHS"), 100.5);
});

test("rejects malformed objective expressions", () => {
  assert.throws(() => context.parseObjectiveFunction("3x1 + nope", "Objective"), /terms such as 3x1/i);
  assert.throws(() => context.parseObjectiveFunction("1/0x1", "Objective"), /zero denominator/i);
});

test("rejects invalid coefficients", () => {
  assert.throws(() => context.parseCoefficients("3, nope", "Objective"), /invalid number/i);
  assert.throws(() => context.parseCoefficients("3, ", "Objective"), /comma-separated/i);
});

test("accepts Unicode minus signs and fixes malformed RHS values clearly", () => {
  assert.equal(context.parseNumericValue("\u22125", "RHS"), -5);
  assert.throws(() => context.parseNumericValue("1/0", "RHS"), /zero denominator/i);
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
