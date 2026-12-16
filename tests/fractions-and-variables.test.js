const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const context = {};
for (const file of ["validation.js", "simplex.js", "maximization.js", "minimization.js", "results.js"]) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "js", "solver", file), "utf8"), context, { filename: file });
}

test("accepts fraction inputs for objective and constraints", () => {
  assert.deepEqual(Array.from(context.parseCoefficients("1/2, 3/4, 2", "Objective")), [0.5, 0.75, 2]);
  assert.equal(context.parseNumericValue("7/3", "RHS"), 7 / 3);
});

test("solves a three-variable maximization model using x1, x2, x3", () => {
  const result = context.solveMax({
    objective: [3, 2, 1],
    constraints: [
      { coeffs: [1, 1, 1], relation: "<=", rhs: 4 },
      { coeffs: [2, 1, 0], relation: "<=", rhs: 5 },
      { coeffs: [0, 1, 2], relation: "<=", rhs: 4 }
    ]
  });

  test("solves a minimization model with greater-than constraints", () => {
    const result = context.solveMin({
      objective: [6, 4],
      constraints: [
        { coeffs: [5, 3], relation: ">=", rhs: 200 },
        { coeffs: [3, 4], relation: ">=", rhs: 100 }
      ]
    });
    assert.equal(result.status, "optimal");
    assert.ok(Math.abs(result.solution[0] - 40) < 1e-8);
    assert.ok(Math.abs(result.solution[1]) < 1e-8);
    assert.ok(Math.abs(result.objective - 240) < 1e-8);
  });
  assert.equal(result.status, "optimal");
  assert.equal(result.solution.length, 3);
  assert.deepEqual(Array.from(result.columns.slice(0, 3)), ["x1", "x2", "x3"]);
});

test("stores pivot highlighting metadata on the tableau before elimination", () => {
  const result = context.solveMax({
    objective: [3, 2],
    constraints: [{ coeffs: [1, 1], relation: "<=", rhs: 4 }]
  });
  assert.equal(result.status, "optimal");
  assert.ok(result.history[0].pivot);
  assert.equal(result.history[0].tableau[result.history[0].pivot.row][result.history[0].pivot.column], result.history[0].pivot.element);
});

test("formats repeating and terminating decimals as fractions", () => {
  assert.equal(context.formatNumber(0.5), "1/2");
  assert.equal(context.formatNumber(1.2), "6/5");
  assert.equal(context.formatNumber(13.8), "69/5");
  assert.equal(context.formatNumber(0.3333333333333), "1/3");
});

test("renders the two-variable standard objective and non-negativity conditions as x and y", () => {
  const problem = {
    mode: "max",
    objective: [1.5, 1.2],
    constraints: [{ coeffs: [2, 3], relation: "<=", rhs: 24 }]
  };
  const originalModel = context.renderOriginalModel(problem);
  const standardForm = context.renderStandardForm(problem);

  assert.ok(originalModel.includes("Objective function"));
  assert.ok(originalModel.includes("Maximize Z = 1.5x + 1.2y"));
  assert.ok(originalModel.includes("Subject to:"));
  assert.ok(originalModel.includes("1.</span><b>2x + 3y ≤ 24"));
  assert.ok(originalModel.includes("Non-negativity restrictions"));
  assert.ok(standardForm.includes("Z − 1.5x − 1.2y = 0"));
  assert.ok(standardForm.includes("x ≥ 0, y ≥ 0"));
});

test("renders signed LP coefficients and each constraint relation accurately", () => {
  const html = context.renderOriginalModel({
    mode: "min",
    objective: [-1.5, 1.2],
    constraints: [
      { coeffs: [2, -3], relation: ">=", rhs: 7 },
      { coeffs: [-4, 0], relation: "=", rhs: -5 }
    ]
  });

  assert.ok(html.includes("Minimize Z = − 1.5x + 1.2y"));
  assert.ok(html.includes("1.</span><b>2x − 3y ≥ 7"));
  assert.ok(html.includes("2.</span><b>− 4x = −5"));
  assert.ok(html.includes("x ≥ 0, y ≥ 0"));
});
