import dotenv from "dotenv";
import connectDb from "../config/database";
import { FormDefinition } from "../models/FormDefinition";

dotenv.config();

/**
 * Seeds the remaining forms: category_upsert, menu_item_upsert, cuisine_upsert, checkout.
 * (restaurant_onboard lives in seedForm.ts.)
 * Run again any time after editing: it updates forms that already exist.
 */
const forms = [
    // ---------------------------------------------------------------- category
    {
        formKey: "category_upsert",
        version: 1,
        isActive: true,
        targetEntity: "category",
        allowedRoles: ["owner"],
        fields: [
            { key: "name", type: "text", label: "Category name", placeholder: "e.g. Starters", required: true, minLength: 2, maxLength: 60, section: "Category details", order: 1 },
            { key: "description", type: "textarea", label: "Description", placeholder: "Short description (optional)", maxLength: 300, section: "Category details", order: 2 },
            { key: "sortOrder", type: "number", label: "Display order", helpText: "Lower numbers show first on your menu.", min: 0, max: 999, defaultValue: 0, section: "Category details", order: 3 },
            { key: "isActive", type: "checkbox", label: "Show this category on the menu", defaultValue: true, section: "Category details", order: 4 },
        ],
    },

    // --------------------------------------------------------------- menu item
    {
        formKey: "menu_item_upsert",
        version: 1,
        isActive: true,
        targetEntity: "menuItem",
        allowedRoles: ["owner"],
        fields: [
            { key: "name", type: "text", label: "Item name", placeholder: "e.g. Paneer Tikka", required: true, minLength: 2, maxLength: 80, section: "Item details", order: 1 },
            { key: "description", type: "textarea", label: "Description", placeholder: "What makes this dish special?", maxLength: 400, section: "Item details", order: 2 },
            { key: "categoryId", type: "select", label: "Category", placeholder: "Select a category", optionsSource: "categories", required: true, section: "Item details", order: 3 },
            { key: "isVeg", type: "checkbox", label: "Vegetarian", defaultValue: true, section: "Item details", order: 4 },

            { key: "price", type: "number", label: "Price (₹)", min: 1, max: 100000, required: true, errorMessage: "Enter a valid price", section: "Pricing & availability", order: 5 },
            { key: "isAvailable", type: "checkbox", label: "Available to order", defaultValue: true, section: "Pricing & availability", order: 6 },

            { key: "image", type: "image", label: "Item photo", helpText: "JPG, PNG or WebP, up to 2 MB.", section: "Photo", order: 7 },
        ],
    },

    // ----------------------------------------------------------------- cuisine
    {
        formKey: "cuisine_upsert",
        version: 1,
        isActive: true,
        targetEntity: "cuisine",
        allowedRoles: ["admin"],
        fields: [
            { key: "name", type: "text", label: "Cuisine name", required: true, minLength: 2, maxLength: 60, section: "Cuisine details", order: 1 },
            { key: "slug", type: "text", label: "Slug", helpText: "Lowercase, used in URLs, e.g. north-indian", pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$", errorMessage: "Use lowercase letters, numbers and hyphens only", section: "Cuisine details", order: 2 },
            { key: "description", type: "textarea", label: "Description", maxLength: 300, section: "Cuisine details", order: 3 },
        ],
    },

    // ---------------------------------------------------------------- checkout
    {
        formKey: "checkout",
        version: 1,
        isActive: true,
        targetEntity: "order",
        allowedRoles: ["customer"],
        fields: [
            {
                key: "deliveryType", type: "radio", label: "How would you like your order?", required: true, defaultValue: "delivery",
                options: [
                    { label: "Delivery", value: "delivery" },
                    { label: "Pickup", value: "pickup" },
                ],
                section: "Order type", order: 1,
            },
            { key: "line1", type: "text", label: "Delivery address", placeholder: "Flat / street / area (needed for delivery)", maxLength: 200, section: "Delivery details", order: 2 },
            { key: "city", type: "text", label: "City", section: "Delivery details", order: 3 },
            { key: "pincode", type: "text", label: "Pincode", pattern: "^[0-9]{6}$", errorMessage: "Pincode must be exactly 6 digits", section: "Delivery details", order: 4 },
            { key: "phone", type: "tel", label: "Contact phone", required: true, pattern: "^[0-9]{10}$", errorMessage: "Phone must be exactly 10 digits", section: "Contact", order: 5 },
            { key: "notes", type: "textarea", label: "Order notes", placeholder: "Anything the restaurant should know?", maxLength: 300, section: "Contact", order: 6 },
            { key: "dummyPayAck", type: "checkbox", label: "I understand this is a test payment", required: true, section: "Payment", order: 7 },
        ],
    },
];

async function seedOtherForms() {
    try {
        await connectDb();

        for (const form of forms) {
            await FormDefinition.findOneAndUpdate(
                { formKey: form.formKey, version: form.version },
                form,
                { upsert: true, new: true }
            );
            console.log(`Form ${form.formKey} v${form.version} saved (${form.fields.length} fields)`);
        }
        process.exit(0);
    } catch (error) {
        console.error("Error seeding forms:", error);
        process.exit(1);
    }
}

seedOtherForms();
