import { z } from "zod";
import type { FormFieldDefinition } from "@/types";

/**
 * Turns the rules stored in a form definition (required, pattern, minLength, min, ...)
 * into zod schemas. The same logic is used on the backend, so both sides agree.
 */

const isImage = (f: FormFieldDefinition) => f.type === "image" || f.type === "images";

function textSchema(field: FormFieldDefinition) {
  const label = field.label;
  let schema = z.string().trim();

  if (field.required) schema = schema.min(1, `${label} is required`);
  if (field.minLength !== undefined) {
    schema = schema.min(field.minLength, `${label} must be at least ${field.minLength} characters`);
  }
  if (field.maxLength !== undefined) {
    schema = schema.max(field.maxLength, `${label} must be at most ${field.maxLength} characters`);
  }
  if (field.pattern) {
    schema = schema.regex(
      new RegExp(field.pattern),
      field.errorMessage ?? `Enter a valid ${label.toLowerCase()}`
    );
  }

  if (field.type === "number") {
    const min = field.min;
    const max = field.max;
    return schema
      .refine((v) => Number.isFinite(Number(v)), `${label} must be a number`)
      .refine((v) => min === undefined || Number(v) >= min, `${label} must be at least ${min}`)
      .refine((v) => max === undefined || Number(v) <= max, `${label} must be at most ${max}`);
  }
  return schema;
}

/** Zod schema for ONE field, based on its type and rules. */
export function buildFieldSchema(field: FormFieldDefinition): z.ZodType {
  const label = field.label;
  const required = `${label} is required`;

  if (isImage(field)) {
    let schema = z.array(z.unknown());
    if (field.required) schema = schema.min(1, required);
    if (field.type === "images" && field.max !== undefined) {
      schema = schema.max(field.max, `You can add up to ${field.max} images`);
    }
    return schema;
  }

  if (field.type === "checkbox") {
    return field.required
      ? z.boolean().refine((v) => v === true, required)
      : z.boolean();
  }

  if (field.type === "multi-select") {
    const schema = z.array(z.string());
    return field.required ? schema.min(1, required) : schema;
  }

  // Text-like fields. An empty optional field skips all the other rules.
  const text = textSchema(field);
  if (field.required) return text;
  return z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    text.optional()
  );
}

export type FieldSchemas = Record<string, z.ZodType>;

export function buildFieldSchemas(fields: FormFieldDefinition[]): FieldSchemas {
  return Object.fromEntries(fields.map((f) => [f.key, buildFieldSchema(f)]));
}

/** First error message for one value, or null when it is valid. */
export function checkValue(schema: z.ZodType, value: unknown): string | null {
  const result = schema.safeParse(value);
  return result.success ? null : (result.error.issues[0]?.message ?? "Invalid value");
}

/** Checks every field; returns { fieldKey: message } for the ones that fail. */
export function checkAll(
  schemas: FieldSchemas,
  values: Record<string, unknown>
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const [key, schema] of Object.entries(schemas)) {
    const message = checkValue(schema, values[key]);
    if (message) errors[key] = message;
  }
  return errors;
}
