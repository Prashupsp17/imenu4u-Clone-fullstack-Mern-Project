import mongoose, { Schema, Document, Model } from "mongoose";

export type FormFieldType =
  | "text"
  | "email"
  | "password"
  | "tel"
  | "textarea"
  | "number"
  | "url"
  | "checkbox"
  | "radio"
  | "select"
  | "multi-select"
  | "date";

export interface IFormFieldOption {
  label: string;
  value: string;
}

export interface IFormField {
  key: string;
  type: FormFieldType | string;
  label: string;
  required?: boolean;
  placeholder?: string;
  helpText?: string;
  defaultValue?: unknown;
  options?: IFormFieldOption[];
  min?: number;
  max?: number;
  pattern?: string;
  minLength?: number;
  maxLength?: number;
  errorMessage?: string;
  optionsSource?: string;
  mapsTo?: string;
  order?: number;
  section?: string;
  visibleWhen?: Record<string, unknown>;
}

export interface IFormDefinition extends Document {
  formKey: string;
  version: number;
  isActive: boolean;
  targetEntity: string;
  allowedRoles: string[];
  fields: IFormField[];
  createdAt: Date;
  updatedAt: Date;
}

const formFieldOptionSchema = new Schema<IFormFieldOption>(
  {
    label: { type: String, required: true },
    value: { type: String, required: true },
  },
  { _id: false }
);

const formFieldSchema = new Schema<IFormField>(
  {
    key: { type: String, required: true },
    type: { type: String, required: true },
    label: { type: String, required: true },
    required: { type: Boolean, default: false },
    placeholder: String,
    helpText: String,
    defaultValue: Schema.Types.Mixed,
    options: [formFieldOptionSchema],
    min: Number,
    max: Number,
    pattern: String,
    minLength: Number,
    maxLength: Number,
    errorMessage: String,
    optionsSource: String,
    mapsTo: String,
    order: { type: Number, default: 0 },
    section: String,
    visibleWhen: Schema.Types.Mixed,
  },
  { _id: false }
);

const formDefinitionSchema = new Schema<IFormDefinition>(
  {
    formKey: { type: String, required: true, trim: true },
    version: { type: Number, required: true },
    isActive: { type: Boolean, default: false },
    targetEntity: {
      type: String,
      required: true,
      enum: ["user", "restaurant", "category", "menuItem", "cuisine", "order"],
    },
    allowedRoles: {
      type: [String],
      default: [],
    },
    fields: {
      type: [formFieldSchema],
      default: [],
    },
  },
  { timestamps: true }
);

formDefinitionSchema.index({ formKey: 1, version: 1 }, { unique: true });
formDefinitionSchema.index({ formKey: 1, isActive: 1 });

export const FormDefinition: Model<IFormDefinition> =
  mongoose.models.FormDefinition ||
  mongoose.model<IFormDefinition>("FormDefinition", formDefinitionSchema);