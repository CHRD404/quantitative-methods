function parseNumericValue(value, label) {
	const text = String(value).trim().replace(/\u2212/g, "-").replace(/\s+/g, "");
	if (!text) throw new Error(label + " is required.");
	let number;
	if (/^[+-]?\d+(?:\.\d+)?\/[+-]?\d+(?:\.\d+)?$/.test(text)) {
		const [numerator, denominator] = text.split("/").map(Number);
		if (denominator === 0) throw new Error(label + " cannot have a zero denominator.");
		number = numerator / denominator;
	} else {
		number = Number(text);
	}
	if (!Number.isFinite(number)) throw new Error(label + " contains an invalid number; enter an integer, decimal, or fraction (for example 3/4).");
	return number;
}

function parseCoefficients(value, label) {
	const text = String(value).replace(/−/g, "-").replace(/\u00d7/g, "*").trim();
	if (text && !text.includes(",") && /(?:x\d+|[xy])/i.test(text)) {
		return parseObjectiveFunction(text, label);
	}
	const parts = text.split(",").map((part) => part.trim());
	if (!parts.length || parts.some((part) => part === "")) {
		throw new Error(label + " must contain comma-separated coefficients (fractions such as 1/2 are allowed).");
	}
	return parts.map((part, index) => parseNumericValue(part, label + " coefficient " + (index + 1)));
}

function parseObjectiveFunction(value, label) {
	let text = String(value).replace(/−/g, "-").replace(/\u00d7/g, "*").replace(/\s+/g, "");
	if (text.includes(",")) return parseCoefficients(value, label);
	if (!text) throw new Error(label + " is required.");
	text = text.replace(/^(?:maximize|max)\s*z?\s*=\s*/i, "");
	text = text.replace(/^z\s*=\s*/i, "");
	if (!text) throw new Error(label + " is required.");

	const coefficients = [];
	let remaining = text;
	while (remaining) {
		const term = remaining.match(/^([+-]?)(?:(\d+(?:\.\d+)?(?:\/[+-]?\d+(?:\.\d+)?)?|\.\d+)\*?)?(x(\d+)|([xy]))/i);
		if (!term) {
			throw new Error(label + " must use terms such as 3x1 + 5x2 (fractions such as 1/2x1 are allowed).");
		}

		let variableIndex;
		if (term[4]) {
			variableIndex = Number(term[4]);
		} else if (term[5] && term[5].toLowerCase() === "y") {
			variableIndex = 2;
		} else {
			variableIndex = 1;
		}
		if (!Number.isSafeInteger(variableIndex) || variableIndex < 1) {
			throw new Error(label + " variable numbers must be positive integers, such as x1 and x2.");
		}
		const magnitude = term[2] ? parseNumericValue(term[2], label) : 1;
		const coefficient = term[1] === "-" ? -magnitude : magnitude;
		coefficients[variableIndex - 1] = (coefficients[variableIndex - 1] || 0) + coefficient;
		remaining = remaining.slice(term[0].length);
	}

	return Array.from({ length: coefficients.length }, (_, index) => coefficients[index] || 0);
}

function validateProblem(objective, rows) {
	if (!objective.length) throw new Error("Enter at least one objective coefficient.");
	if (objective.some((value) => !Number.isFinite(value))) throw new Error("Objective function contains an invalid number.");
	if (!rows.length) throw new Error("Add at least one constraint.");
	rows.forEach((row, index) => {
		const constraintNumber = index + 1;
		if (row.coeffs.length !== objective.length) {
			throw new Error("Constraint " + constraintNumber + " must have " + objective.length + " coefficients, in x1, x2, x3... order.");
		}
		if (row.coeffs.some((value) => !Number.isFinite(value))) throw new Error("Constraint " + constraintNumber + " contains an invalid coefficient.");
		if (!["<=", ">=", "="].includes(row.relation)) throw new Error("Constraint " + constraintNumber + " has an invalid relation.");
		if (!Number.isFinite(row.rhs)) throw new Error("Constraint " + constraintNumber + " has an invalid right-hand side.");
	});
}
