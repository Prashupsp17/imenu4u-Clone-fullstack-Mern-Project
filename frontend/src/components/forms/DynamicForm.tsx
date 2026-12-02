"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { cuisinesApi, entitiesApi, formsApi, ownerCatalogApi } from "@/lib/api";
import { buildFieldSchemas, checkAll, checkValue } from "@/lib/forms/formSchema";
import type { FormDefinition, FormFieldDefinition } from "@/types";
import { ImageUpload, type ImageItem } from "./ImageUpload";

type Values = Record<string, unknown>;
type Option = { label: string; value: string };

const inputClass =
  "w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900";

const isImageField = (f: FormFieldDefinition) => f.type === "image" || f.type === "images";

/** Where `optionsSource` values come from. Add a new entry to support a new source. */
const optionSources: Record<string, () => Promise<Option[]>> = {
  cuisines: async () => {
    const res = await cuisinesApi.listCuisines();
    if (!res.success || !Array.isArray(res.data)) return [];
    return (res.data as { _id: string; name: string }[]).map((c) => ({
      label: c.name,
      value: c._id,
    }));
  },
  categories: async () => {
    const res = await ownerCatalogApi.listMyCategories();
    if (!res.success || !Array.isArray(res.data)) return [];
    return res.data.map((c) => ({ label: c.name, value: c._id }));
  },
};

function buildInitialValues(definition: FormDefinition, initial?: Values): Values {
  const out: Values = {};
  for (const field of definition.fields) {
    const given = initial?.[field.key] ?? field.defaultValue;

    if (isImageField(field)) {
      const urls = Array.isArray(given) ? given : given ? [given] : [];
      out[field.key] = (urls as string[]).map(
        (url, i): ImageItem => ({ id: `saved-${field.key}-${i}`, url })
      );
    } else if (field.type === "checkbox") {
      out[field.key] = Boolean(given);
    } else if (field.type === "multi-select") {
      out[field.key] = Array.isArray(given) ? given.map(String) : [];
    } else {
      out[field.key] = given === undefined || given === null ? "" : String(given);
    }
  }
  return out;
}

/** Fields with no "leave the field" moment are checked as soon as they change. */
const validatesImmediately = (field: FormFieldDefinition) =>
  ["checkbox", "radio", "select", "multi-select", "image", "images"].includes(field.type);

/** Plain JSON values (no files): numbers become numbers, empty strings are dropped. */
function toJsonValues(fields: FormFieldDefinition[], values: Values): Values {
  const out: Values = {};
  for (const field of fields) {
    const value = values[field.key];
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed === "") continue;
      out[field.key] = field.type === "number" ? Number(trimmed) : trimmed;
    } else {
      out[field.key] = value;
    }
  }
  return out;
}

function toFormData(
  definition: FormDefinition,
  values: Values,
  extraBody?: Values
): FormData {
  const body = new FormData();
  body.append("formKey", definition.formKey);
  body.append("formVersion", String(definition.version));

  for (const field of definition.fields) {
    const value = values[field.key];
    if (isImageField(field)) {
      for (const item of value as ImageItem[]) {
        if (item.file) body.append(field.key, item.file);
        else body.append(`keep_${field.key}`, item.url);
      }
    } else if (Array.isArray(value)) {
      value.forEach((v) => body.append(field.key, String(v)));
    } else if (typeof value === "boolean") {
      body.append(field.key, String(value));
    } else {
      body.append(field.key, typeof value === "string" ? value.trim() : "");
    }
  }
  for (const [key, value] of Object.entries(extraBody ?? {})) {
    body.append(key, String(value));
  }
  return body;
}

interface FormBodyProps {
  definition: FormDefinition;
  submitUrl: string;
  method: "POST" | "PATCH";
  onSuccess?: (data: unknown) => void;
  extraBody?: Values;
  initialValues?: Values;
  submitLabel?: string;
  onSubmit?: (definition: FormDefinition, values: Values) => Promise<void>;
}

function FormBody({
  definition,
  submitUrl,
  method,
  onSuccess,
  extraBody,
  initialValues,
  submitLabel,
  onSubmit,
}: FormBodyProps) {
  const [values, setValues] = useState<Values>(() =>
    buildInitialValues(definition, initialValues)
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [options, setOptions] = useState<Record<string, Option[]>>({});

  // Load options for fields that use `optionsSource` (e.g. cuisines).
  useEffect(() => {
    const sources = new Set(
      definition.fields.map((f) => f.optionsSource).filter((s): s is string => Boolean(s))
    );
    sources.forEach((source) => {
      const load = optionSources[source];
      if (!load) return;
      load().then((list) => setOptions((current) => ({ ...current, [source]: list })));
    });
  }, [definition]);

  const fields = [...definition.fields].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  // Rules from the form definition -> zod schemas (built once per definition).
  const schemas = useMemo(() => buildFieldSchemas(definition.fields), [definition]);

  // Group by `section`, keeping first-seen order.
  const sections: { title: string | undefined; fields: FormFieldDefinition[] }[] = [];
  for (const field of fields) {
    let group = sections.find((s) => s.title === field.section);
    if (!group) {
      group = { title: field.section, fields: [] };
      sections.push(group);
    }
    group.fields.push(field);
  }

  const optionsFor = (field: FormFieldDefinition): Option[] =>
    field.optionsSource ? (options[field.optionsSource] ?? []) : (field.options ?? []);

  // Re-check one field and update only that field's message (keeps the others, and _form).
  function checkField(field: FormFieldDefinition, value: unknown) {
    const message = checkValue(schemas[field.key], value);
    setErrors((current) => {
      const next = { ...current };
      if (message) next[field.key] = message;
      else delete next[field.key];
      return next;
    });
  }

  function setValue(key: string, value: unknown) {
    setSaved(false);
    setValues((current) => ({ ...current, [key]: value }));

    // Validate while typing, but only once the user has left the field before
    // (or straight away for radios, checkboxes, dropdowns and images).
    const field = fields.find((f) => f.key === key);
    if (field && (touched[key] || validatesImmediately(field))) {
      setTouched((current) => ({ ...current, [key]: true }));
      checkField(field, value);
    }
  }

  function handleBlur(field: FormFieldDefinition) {
    setTouched((current) => ({ ...current, [field.key]: true }));
    checkField(field, values[field.key]);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaved(false);

    // Submitting checks every field and switches on live validation for all of them.
    setTouched(Object.fromEntries(fields.map((f) => [f.key, true])));
    const nextErrors = checkAll(schemas, values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      if (onSubmit) {
        await onSubmit(definition, toJsonValues(fields, values));
        return;
      }
      const hasFiles = fields.some(isImageField);
      const res = hasFiles
        ? await entitiesApi.submitDynamicFormData(
            method,
            submitUrl,
            toFormData(definition, values, extraBody)
          )
        : await entitiesApi.submitDynamicForm(method, submitUrl, definition.formKey, definition.version, {
            ...toJsonValues(fields, values),
            ...extraBody,
          });

      if (res.success) {
        setSaved(true);
        onSuccess?.(res.data);
      } else if (res.errors) {
        setErrors({ ...res.errors, ...(res.message ? { _form: res.message } : {}) });
      } else {
        setErrors({ _form: res.message ?? "Submit failed" });
      }
    } catch {
      setErrors({ _form: "Submit failed" });
    } finally {
      setSubmitting(false);
    }
  }

  function renderField(field: FormFieldDefinition) {
    const value = values[field.key];
    const error = errors[field.key];
    const star = field.required ? " *" : "";
    const help = field.helpText ? (
      <span className="block text-xs text-zinc-500">{field.helpText}</span>
    ) : null;
    const errorText = error ? <span className="block text-xs text-red-600">{error}</span> : null;

    if (isImageField(field)) {
      return (
        <ImageUpload
          key={field.key}
          label={field.label}
          hint={field.helpText}
          required={field.required}
          items={value as ImageItem[]}
          onChange={(items) => setValue(field.key, items)}
          max={field.type === "image" ? 1 : (field.max ?? 5)}
          error={error}
        />
      );
    }

    if (field.type === "checkbox") {
      return (
        <div key={field.key} className="space-y-1 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="h-4 w-4"
              checked={value === true}
              onChange={(e) => setValue(field.key, e.target.checked)}
            />
            <span className="font-medium">
              {field.label}
              {star}
            </span>
          </label>
          {help}
          {errorText}
        </div>
      );
    }

    if (field.type === "radio" || field.type === "multi-select") {
      const list = optionsFor(field);
      const multi = field.type === "multi-select";
      const selected = multi ? (value as string[]) : [];
      return (
        <div key={field.key} className="space-y-1 text-sm">
          <span className="font-medium">
            {field.label}
            {star}
          </span>
          {help}
          {list.length === 0 ? (
            <p className="text-xs text-zinc-500">No options available yet.</p>
          ) : (
            <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
              {list.map((opt) => (
                <label key={opt.value} className="flex items-center gap-1.5">
                  <input
                    type={multi ? "checkbox" : "radio"}
                    name={field.key}
                    value={opt.value}
                    checked={multi ? selected.includes(opt.value) : value === opt.value}
                    onChange={() =>
                      setValue(
                        field.key,
                        multi
                          ? selected.includes(opt.value)
                            ? selected.filter((v) => v !== opt.value)
                            : [...selected, opt.value]
                          : opt.value
                      )
                    }
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          )}
          {errorText}
        </div>
      );
    }

    return (
      <label key={field.key} className="block space-y-1 text-sm">
        <span className="font-medium">
          {field.label}
          {star}
        </span>
        {field.type === "textarea" ? (
          <textarea
            rows={3}
            className={inputClass}
            placeholder={field.placeholder}
            value={String(value ?? "")}
            onChange={(e) => setValue(field.key, e.target.value)}
            onBlur={() => handleBlur(field)}
          />
        ) : field.type === "select" ? (
          <select
            className={inputClass}
            value={String(value ?? "")}
            onChange={(e) => setValue(field.key, e.target.value)}
            onBlur={() => handleBlur(field)}
          >
            <option value="">{field.placeholder ?? "Select…"}</option>
            {optionsFor(field).map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            type={field.type}
            className={inputClass}
            placeholder={field.placeholder}
            min={field.type === "number" ? field.min : undefined}
            max={field.type === "number" ? field.max : undefined}
            value={String(value ?? "")}
            onChange={(e) => setValue(field.key, e.target.value)}
            onBlur={() => handleBlur(field)}
          />
        )}
        {help}
        {errorText}
      </label>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8" noValidate>
      {errors._form ? <p className="text-sm text-red-600">{errors._form}</p> : null}
      {saved ? <p className="text-sm text-green-700">Saved successfully</p> : null}

      {sections.map((group, i) => (
        <section key={group.title ?? `section-${i}`} className="space-y-4">
          {group.title ? (
            <h2 className="border-b border-zinc-200 pb-2 text-base font-semibold dark:border-zinc-800">
              {group.title}
            </h2>
          ) : null}
          {group.fields.map(renderField)}
        </section>
      ))}

      <button
        type="submit"
        disabled={submitting}
        className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {submitting ? "Saving…" : (submitLabel ?? "Submit")}
      </button>
    </form>
  );
}

interface DynamicFormProps {
  formKey: string;
  submitUrl: string;
  method?: "POST" | "PATCH";
  onSuccess?: (data: unknown) => void;
  extraBody?: Values;
  /** Prefill values by field key (image fields take a URL or a list of URLs). */
  initialValues?: Values;
  submitLabel?: string;
  /** Custom submit (e.g. checkout) — skips entitiesApi */
  onSubmit?: (definition: FormDefinition, values: Values) => Promise<void>;
}

export function DynamicForm({ formKey, method = "POST", ...rest }: DynamicFormProps) {
  const [definition, setDefinition] = useState<FormDefinition | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    formsApi.getFormDefinition(formKey).then((def) => {
      if (!active) return;
      setDefinition(def);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [formKey]);

  if (loading) return <p className="text-sm text-zinc-500">Loading form…</p>;
  if (!definition) return <p className="text-sm text-amber-700">Form definition not found.</p>;

  return <FormBody definition={definition} method={method} {...rest} />;
}
