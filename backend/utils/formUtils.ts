import mongoose from "mongoose";
import { FormDefinition, IFormField } from "../models/FormDefinition";

export type FormValues = Record<string, unknown>;

const IMAGE_TYPES = ["image", "images"];
export const isImageField = (field: IFormField) => IMAGE_TYPES.includes(field.type);

/** The newest active version of a form, or null. */
export async function loadForm(formKey: string) {
  return FormDefinition.findOne({ formKey, isActive: true }).sort({ version: -1 });
}

const toArray = (value: unknown): string[] => {
  if (value === undefined || value === null || value === "") return [];
  return (Array.isArray(value) ? value : [value]).map(String).filter((v) => v !== "");
};

/**
 * Turns the request body into clean typed values, one per form field.
 * Works for both ways the frontend sends a form:
 *   - JSON:      { formKey, formVersion, values: { ... } }
 *   - multipart: flat fields (numbers/booleans arrive as strings, arrays repeat the key)
 * Image fields are not read here (multer puts the files in req.files).
 */
export function readFormValues(fields: IFormField[], body: Record<string, unknown>): FormValues {
  const source = (body.values && typeof body.values === "object" ? body.values : body) as Record<string, unknown>;
  const out: FormValues = {};

  for (const field of fields) {
    if (isImageField(field)) continue;
    const raw = source[field.key];

    if (field.type === "checkbox") {
      out[field.key] = raw === true || raw === "true";
    } else if (field.type === "multi-select") {
      out[field.key] = toArray(raw);
    } else if (field.type === "number") {
      if (raw === undefined || raw === null || String(raw).trim() === "") continue;
      out[field.key] = Number(raw);
    } else {
      if (raw === undefined || raw === null) continue;
      const text = String(raw).trim();
      if (text !== "") out[field.key] = text;
    }
  }
  return out;
}

const isEmpty = (value: unknown) =>
  value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0);

/**
 * Checks values against the rules stored in the form definition.
 * Returns { fieldKey: message } (empty object = valid). Image fields are skipped.
 */
export function validateValues(fields: IFormField[], values: FormValues): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const field of fields) {
    if (isImageField(field)) continue;
    const value = values[field.key];

    if (field.type === "checkbox") {
      if (field.required && value !== true) errors[field.key] = `${field.label} is required`;
      continue;
    }

    if (isEmpty(value)) {
      if (field.required) errors[field.key] = `${field.label} is required`;
      continue;
    }

    if (field.type === "number") {
      const n = value as number;
      if (Number.isNaN(n)) errors[field.key] = `${field.label} must be a number`;
      else if (field.min !== undefined && n < field.min) errors[field.key] = `${field.label} must be at least ${field.min}`;
      else if (field.max !== undefined && n > field.max) errors[field.key] = `${field.label} must be at most ${field.max}`;
      continue;
    }

    if (field.type === "multi-select" || field.type === "select" || field.type === "radio") {
      const chosen = Array.isArray(value) ? (value as string[]) : [String(value)];
      if (field.options && field.options.length > 0) {
        const allowed = field.options.map((o) => o.value);
        if (chosen.some((c) => !allowed.includes(c))) errors[field.key] = `${field.label} has an invalid choice`;
      } else if (field.optionsSource && chosen.some((c) => !mongoose.isValidObjectId(c))) {
        errors[field.key] = `${field.label} has an invalid choice`;
      }
      continue;
    }

    const text = String(value);
    if (field.minLength !== undefined && text.length < field.minLength) {
      errors[field.key] = `${field.label} must be at least ${field.minLength} characters`;
    } else if (field.maxLength !== undefined && text.length > field.maxLength) {
      errors[field.key] = `${field.label} must be at most ${field.maxLength} characters`;
    } else if (field.pattern && !new RegExp(field.pattern).test(text)) {
      errors[field.key] = field.errorMessage ?? `${field.label} is not valid`;
    } else if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
      errors[field.key] = "Enter a valid email";
    } else if (field.type === "time" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(text)) {
      errors[field.key] = `${field.label} must be a time like 09:30`;
    }
  }
  return errors;
}
