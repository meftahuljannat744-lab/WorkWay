// Small, dependency-free validation helpers shared by the route files.

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateString(value) {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isHttpUrl(value) {
  if (typeof value !== "string") return false;

  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function toPositiveInt(value) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
}

function parseBoolean(value) {
  if (value === true || value === 1 || value === "1" || value === "true") return true;
  if (value === false || value === 0 || value === "0" || value === "false") return false;
  return undefined;
}

/**
 * Validates and normalises a request body against a field specification.
 *
 * spec: { fieldName: { type: "string"|"text"|"date"|"bool"|"url"|"enum"|"int"|"number",
 *                      max?, required?, values?, min? } }
 *
 * Returns { errors: string[], values: { field: normalisedValue } } containing only the
 * fields present in the body. With { partial: false } required fields must be present.
 */
function validateFields(body, spec, { partial = false } = {}) {
  const errors = [];
  const values = {};
  const source = body && typeof body === "object" ? body : {};

  for (const [field, rule] of Object.entries(spec)) {
    const present = Object.prototype.hasOwnProperty.call(source, field);

    if (!present) {
      if (rule.required && !partial) {
        errors.push(`${field} is required.`);
      }
      continue;
    }

    let value = source[field];

    if (typeof value === "string") {
      value = value.trim();
    }

    if (value === "" || value === null) {
      if (rule.required) {
        errors.push(`${field} is required.`);
      } else {
        values[field] = rule.type === "bool" ? 0 : null;
      }
      continue;
    }

    switch (rule.type) {
      case "string":
      case "text": {
        if (typeof value !== "string") {
          errors.push(`${field} must be text.`);
        } else if (rule.max && value.length > rule.max) {
          errors.push(`${field} must be at most ${rule.max} characters.`);
        } else {
          values[field] = value;
        }
        break;
      }
      case "date": {
        if (!isValidDateString(value)) {
          errors.push(`${field} must be a valid date (YYYY-MM-DD).`);
        } else {
          values[field] = value;
        }
        break;
      }
      case "bool": {
        const parsed = parseBoolean(value);
        if (parsed === undefined) {
          errors.push(`${field} must be true or false.`);
        } else {
          values[field] = parsed ? 1 : 0;
        }
        break;
      }
      case "url": {
        if (!isHttpUrl(value)) {
          errors.push(`${field} must be a valid http(s) URL.`);
        } else if (rule.max && value.length > rule.max) {
          errors.push(`${field} must be at most ${rule.max} characters.`);
        } else {
          values[field] = value;
        }
        break;
      }
      case "enum": {
        const upper = typeof value === "string" ? value.toUpperCase() : value;
        if (!rule.values.includes(upper)) {
          errors.push(`${field} must be one of: ${rule.values.join(", ")}.`);
        } else {
          values[field] = upper;
        }
        break;
      }
      case "int": {
        const number = Number(value);
        if (!Number.isInteger(number) || number < (rule.min ?? 1)) {
          errors.push(`${field} must be a valid number.`);
        } else {
          values[field] = number;
        }
        break;
      }
      case "number": {
        const number = Number(value);
        if (!Number.isFinite(number) || number < (rule.min ?? 0) || (rule.maxValue != null && number > rule.maxValue)) {
          errors.push(`${field} must be a valid number.`);
        } else {
          values[field] = number;
        }
        break;
      }
      default:
        values[field] = value;
    }
  }

  return { errors, values };
}

const sendValidationError = (res, errors) =>
  res.status(400).json({
    success: false,
    message: errors[0],
    errors
  });

module.exports = {
  isValidDateString,
  isHttpUrl,
  toPositiveInt,
  parseBoolean,
  validateFields,
  sendValidationError
};
