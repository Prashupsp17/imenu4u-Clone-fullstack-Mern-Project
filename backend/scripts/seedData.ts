import dotenv from "dotenv";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import connectDb from "../config/database";
import { User } from "../models/User";

dotenv.config();

/**
 * Sample data so you can build/test the APIs and the UI:
 *   - 11 cuisines
 *   - 20 restaurant owners, each with 1 restaurant, categories and menu items
 *   - 20 customers
 *   - 1 employee (platform staff, role "admin")
 *
 * Safe to run again: users/cuisines/restaurants are matched by email/slug/owner and updated,
 * and the categories + menu items of these restaurants are rebuilt.
 *
 * Every account uses the password:  Test@1234
 *
 * Collections written (plain driver, so it works with whatever models you write):
 *   users, cuisines, restaurants, categories, menuitems
 */

const PASSWORD = "Test@1234";
const EMAIL_DOMAIN = "imenu4u.test";

// ------------------------------------------------------------------ cuisines
type Item = [name: string, price: number, isVeg: boolean];
type CuisineTemplate = {
    slug: string;
    name: string;
    description: string;
    categories: { name: string; items: Item[] }[];
};

const cuisines: CuisineTemplate[] = [
    {
        slug: "north-indian", name: "North Indian", description: "Rich gravies, tandoor and breads.",
        categories: [
            { name: "Starters", items: [["Paneer Tikka", 260, true], ["Chicken Tikka", 300, false], ["Hara Bhara Kabab", 220, true], ["Tandoori Chicken", 340, false]] },
            { name: "Main Course", items: [["Butter Chicken", 340, false], ["Dal Makhani", 240, true], ["Paneer Butter Masala", 290, true], ["Kadai Chicken", 330, false]] },
            { name: "Breads & Rice", items: [["Butter Naan", 60, true], ["Garlic Naan", 70, true], ["Tandoori Roti", 30, true], ["Jeera Rice", 140, true]] },
        ],
    },
    {
        slug: "south-indian", name: "South Indian", description: "Dosas, idlis and filter coffee.",
        categories: [
            { name: "Breakfast", items: [["Masala Dosa", 110, true], ["Idli Sambar", 80, true], ["Medu Vada", 90, true], ["Rava Upma", 70, true]] },
            { name: "Meals & Rice", items: [["Veg Thali", 180, true], ["Curd Rice", 100, true], ["Lemon Rice", 110, true], ["Chicken Chettinad", 290, false]] },
            { name: "Specials", items: [["Mysore Masala Dosa", 140, true], ["Uttapam", 120, true], ["Pongal", 100, true], ["Filter Coffee", 50, true]] },
        ],
    },
    {
        slug: "chinese", name: "Chinese", description: "Indo-Chinese favourites.",
        categories: [
            { name: "Starters", items: [["Veg Manchurian", 180, true], ["Chilli Chicken", 240, false], ["Veg Spring Rolls", 160, true], ["Crispy Corn", 170, true]] },
            { name: "Noodles & Rice", items: [["Hakka Noodles", 170, true], ["Schezwan Fried Rice", 190, true], ["Chicken Noodles", 210, false], ["Burnt Garlic Rice", 180, true]] },
            { name: "Soups", items: [["Hot & Sour Soup", 120, true], ["Manchow Soup", 120, true], ["Sweet Corn Chicken Soup", 140, false], ["Lemon Coriander Soup", 110, true]] },
        ],
    },
    {
        slug: "italian", name: "Italian", description: "Wood-fired pizzas and fresh pasta.",
        categories: [
            { name: "Pizzas", items: [["Margherita", 280, true], ["Farmhouse", 340, true], ["Pepperoni", 390, false], ["Paneer Tikka Pizza", 360, true]] },
            { name: "Pasta", items: [["Alfredo Penne", 290, true], ["Arrabbiata Penne", 270, true], ["Chicken Lasagna", 360, false], ["Mac & Cheese", 260, true]] },
            { name: "Sides", items: [["Garlic Bread", 150, true], ["Bruschetta", 190, true], ["Caesar Salad", 220, true], ["Stuffed Garlic Bread", 210, true]] },
        ],
    },
    {
        slug: "mexican", name: "Mexican", description: "Tacos, burritos and nachos.",
        categories: [
            { name: "Tacos & Burritos", items: [["Veg Tacos", 220, true], ["Chicken Tacos", 260, false], ["Bean Burrito", 240, true], ["Chicken Burrito", 290, false]] },
            { name: "Nachos & Quesadillas", items: [["Loaded Nachos", 250, true], ["Cheese Quesadilla", 230, true], ["Chicken Quesadilla", 270, false], ["Salsa & Chips", 150, true]] },
            { name: "Bowls", items: [["Burrito Bowl", 280, true], ["Chicken Rice Bowl", 310, false], ["Mexican Rice", 160, true], ["Guacamole", 180, true]] },
        ],
    },
    {
        slug: "continental", name: "Continental", description: "Grills, steaks and comfort plates.",
        categories: [
            { name: "Starters", items: [["Mushroom Soup", 160, true], ["Chicken Wings", 290, false], ["Stuffed Mushrooms", 240, true], ["Greek Salad", 230, true]] },
            { name: "Grills & Mains", items: [["Grilled Chicken Steak", 420, false], ["Veg Steak", 340, true], ["Fish & Chips", 390, false], ["Cottage Cheese Steak", 360, true]] },
            { name: "Sides", items: [["Mashed Potatoes", 140, true], ["French Fries", 120, true], ["Garlic Butter Veggies", 160, true], ["Coleslaw", 110, true]] },
        ],
    },
    {
        slug: "biryani", name: "Biryani", description: "Slow-cooked dum biryani and kebabs.",
        categories: [
            { name: "Biryani", items: [["Veg Dum Biryani", 240, true], ["Chicken Dum Biryani", 300, false], ["Mutton Biryani", 380, false], ["Egg Biryani", 250, false]] },
            { name: "Kebabs", items: [["Chicken Seekh Kebab", 280, false], ["Paneer Kebab", 250, true], ["Mutton Galouti", 340, false], ["Veg Shami Kebab", 230, true]] },
            { name: "Sides", items: [["Mirchi Ka Salan", 90, true], ["Boondi Raita", 70, true], ["Double Ka Meetha", 130, true], ["Onion Salad", 40, true]] },
        ],
    },
    {
        slug: "street-food", name: "Street Food", description: "Chaats, rolls and quick bites.",
        categories: [
            { name: "Chaat", items: [["Pani Puri", 60, true], ["Sev Puri", 70, true], ["Dahi Puri", 80, true], ["Bhel Puri", 60, true]] },
            { name: "Rolls & Sandwiches", items: [["Paneer Kathi Roll", 140, true], ["Chicken Kathi Roll", 170, false], ["Veg Grilled Sandwich", 110, true], ["Vada Pav", 40, true]] },
            { name: "Hot Snacks", items: [["Pav Bhaji", 150, true], ["Samosa Chaat", 90, true], ["Aloo Tikki", 80, true], ["Misal Pav", 120, true]] },
        ],
    },
    {
        slug: "seafood", name: "Seafood", description: "Fresh catch, coastal style.",
        categories: [
            { name: "Starters", items: [["Fish Fingers", 320, false], ["Prawn Koliwada", 380, false], ["Calamari Rings", 360, false], ["Tandoori Pomfret", 480, false]] },
            { name: "Curries & Mains", items: [["Goan Fish Curry", 360, false], ["Butter Garlic Prawns", 440, false], ["Malvani Fish Thali", 420, false], ["Crab Masala", 520, false]] },
            { name: "Rice & Breads", items: [["Steamed Rice", 100, true], ["Neer Dosa", 80, true], ["Fish Biryani", 360, false], ["Solkadhi", 70, true]] },
        ],
    },
    {
        slug: "fast-food", name: "Fast Food", description: "Burgers, fries and wraps.",
        categories: [
            { name: "Burgers", items: [["Aloo Tikki Burger", 110, true], ["Cheese Veg Burger", 150, true], ["Crispy Chicken Burger", 190, false], ["Double Patty Burger", 240, false]] },
            { name: "Wraps & Rolls", items: [["Paneer Wrap", 160, true], ["Chicken Wrap", 190, false], ["Falafel Wrap", 170, true], ["Egg Roll", 120, false]] },
            { name: "Sides", items: [["French Fries", 100, true], ["Peri Peri Fries", 130, true], ["Onion Rings", 120, true], ["Chicken Nuggets", 170, false]] },
        ],
    },
    {
        slug: "desserts", name: "Desserts", description: "Cakes, ice creams and sweets.",
        categories: [
            { name: "Cakes & Pastries", items: [["Chocolate Truffle Pastry", 120, true], ["Red Velvet Slice", 140, true], ["Blueberry Cheesecake", 180, true], ["Black Forest Pastry", 110, true]] },
            { name: "Ice Cream", items: [["Vanilla Scoop", 70, true], ["Chocolate Sundae", 160, true], ["Butterscotch Scoop", 80, true], ["Brownie with Ice Cream", 190, true]] },
            { name: "Indian Sweets", items: [["Gulab Jamun", 90, true], ["Rasmalai", 120, true], ["Jalebi", 80, true], ["Kaju Katli (4 pcs)", 150, true]] },
        ],
    },
];

const beverages: Item[] = [
    ["Masala Chai", 40, true],
    ["Cold Coffee", 120, true],
    ["Fresh Lime Soda", 80, true],
    ["Mango Lassi", 110, true],
];

// --------------------------------------------------------------- restaurants
type FoodType = "veg" | "non-veg" | "seafood" | "eggetarian" | "vegan" | "jain" | "halal";
type RestaurantSeed = {
    name: string; city: string; state: string; pincode: string; address: string;
    cuisines: string[]; foodTypes: FoodType[]; avgCostForTwo: number;
    open: string; close: string; delivery: boolean; pickup: boolean; about: string;
};

const restaurants: RestaurantSeed[] = [
    { name: "Spice Garden", city: "Pune", state: "Maharashtra", pincode: "411001", address: "12 MG Road, Camp", cuisines: ["north-indian", "biryani"], foodTypes: ["veg", "non-veg", "halal"], avgCostForTwo: 700, open: "11:00", close: "23:00", delivery: true, pickup: true, about: "Family restaurant serving classic North Indian curries and tandoor." },
    { name: "Dosa Junction", city: "Bengaluru", state: "Karnataka", pincode: "560001", address: "45 Church Street", cuisines: ["south-indian"], foodTypes: ["veg"], avgCostForTwo: 350, open: "07:00", close: "22:00", delivery: true, pickup: true, about: "Crisp dosas, soft idlis and strong filter coffee, all day." },
    { name: "Dragon Wok", city: "Mumbai", state: "Maharashtra", pincode: "400050", address: "Linking Road, Bandra West", cuisines: ["chinese", "fast-food"], foodTypes: ["veg", "non-veg"], avgCostForTwo: 600, open: "12:00", close: "23:30", delivery: true, pickup: true, about: "Indo-Chinese comfort food, wok-tossed to order." },
    { name: "La Pizzeria", city: "Pune", state: "Maharashtra", pincode: "411038", address: "Koregaon Park Lane 5", cuisines: ["italian", "desserts"], foodTypes: ["veg", "non-veg"], avgCostForTwo: 900, open: "12:00", close: "23:00", delivery: true, pickup: true, about: "Wood-fired pizzas and handmade pasta." },
    { name: "Taco Fiesta", city: "Delhi", state: "Delhi", pincode: "110001", address: "Connaught Place, Block F", cuisines: ["mexican", "fast-food"], foodTypes: ["veg", "non-veg"], avgCostForTwo: 650, open: "12:00", close: "23:00", delivery: true, pickup: false, about: "Loaded tacos, burritos and nachos." },
    { name: "The Biryani House", city: "Hyderabad", state: "Telangana", pincode: "500001", address: "Abids Main Road", cuisines: ["biryani", "north-indian"], foodTypes: ["non-veg", "veg", "halal"], avgCostForTwo: 800, open: "11:30", close: "23:30", delivery: true, pickup: true, about: "Authentic Hyderabadi dum biryani cooked on slow fire." },
    { name: "Chaat Corner", city: "Mumbai", state: "Maharashtra", pincode: "400001", address: "Fort, Near CST", cuisines: ["street-food"], foodTypes: ["veg", "jain"], avgCostForTwo: 250, open: "10:00", close: "22:00", delivery: true, pickup: true, about: "Mumbai street chaat made fresh, with Jain options." },
    { name: "Coastal Catch", city: "Mumbai", state: "Maharashtra", pincode: "400028", address: "Shivaji Park Road", cuisines: ["seafood"], foodTypes: ["non-veg", "seafood"], avgCostForTwo: 1200, open: "12:00", close: "23:00", delivery: false, pickup: true, about: "Fresh seafood in Malvani and Goan style." },
    { name: "Burger Barn", city: "Bengaluru", state: "Karnataka", pincode: "560034", address: "5th Block, Koramangala", cuisines: ["fast-food"], foodTypes: ["veg", "non-veg"], avgCostForTwo: 450, open: "11:00", close: "01:00", delivery: true, pickup: true, about: "Juicy burgers, wraps and fries, late into the night." },
    { name: "Sweet Tooth Bakery", city: "Pune", state: "Maharashtra", pincode: "411004", address: "FC Road", cuisines: ["desserts"], foodTypes: ["veg", "eggetarian"], avgCostForTwo: 400, open: "09:00", close: "22:00", delivery: true, pickup: true, about: "Cakes, pastries, ice creams and Indian sweets." },
    { name: "Tandoori Nights", city: "Delhi", state: "Delhi", pincode: "110016", address: "Hauz Khas Village", cuisines: ["north-indian"], foodTypes: ["veg", "non-veg", "halal"], avgCostForTwo: 1000, open: "12:00", close: "00:00", delivery: true, pickup: true, about: "Smoky tandoori kebabs and rich curries." },
    { name: "Udupi Bhavan", city: "Bengaluru", state: "Karnataka", pincode: "560004", address: "Basavanagudi Main Road", cuisines: ["south-indian"], foodTypes: ["veg", "jain"], avgCostForTwo: 300, open: "06:30", close: "21:30", delivery: true, pickup: true, about: "Pure vegetarian South Indian tiffins and meals." },
    { name: "Pasta Palace", city: "Hyderabad", state: "Telangana", pincode: "500033", address: "Road No. 36, Jubilee Hills", cuisines: ["italian", "continental"], foodTypes: ["veg", "non-veg"], avgCostForTwo: 1100, open: "12:00", close: "23:00", delivery: true, pickup: true, about: "Creamy pastas, pizzas and continental plates." },
    { name: "Green Bowl", city: "Pune", state: "Maharashtra", pincode: "411045", address: "Baner Road", cuisines: ["continental", "mexican"], foodTypes: ["veg", "vegan"], avgCostForTwo: 700, open: "10:00", close: "22:00", delivery: true, pickup: true, about: "Healthy bowls, salads and vegan-friendly plates." },
    { name: "Mughlai Darbar", city: "Delhi", state: "Delhi", pincode: "110006", address: "Jama Masjid Road, Old Delhi", cuisines: ["biryani", "north-indian"], foodTypes: ["non-veg", "halal"], avgCostForTwo: 850, open: "11:00", close: "23:30", delivery: true, pickup: true, about: "Old Delhi Mughlai flavours: kebabs, korma and biryani." },
    { name: "Wok & Roll", city: "Bengaluru", state: "Karnataka", pincode: "560038", address: "100 Feet Road, Indiranagar", cuisines: ["chinese", "street-food"], foodTypes: ["veg", "non-veg"], avgCostForTwo: 550, open: "12:00", close: "23:00", delivery: true, pickup: true, about: "Noodles, rolls and soups that hit the spot." },
    { name: "Konkan Kitchen", city: "Mumbai", state: "Maharashtra", pincode: "400064", address: "Malad West, Link Road", cuisines: ["seafood", "north-indian"], foodTypes: ["non-veg", "seafood", "veg"], avgCostForTwo: 950, open: "11:30", close: "23:00", delivery: true, pickup: true, about: "Coastal Konkan thalis and fresh seafood." },
    { name: "Midnight Munchies", city: "Hyderabad", state: "Telangana", pincode: "500081", address: "Madhapur, HITEC City", cuisines: ["fast-food", "street-food"], foodTypes: ["veg", "non-veg"], avgCostForTwo: 400, open: "16:00", close: "03:00", delivery: true, pickup: false, about: "Late-night burgers, rolls and chaat." },
    { name: "Amritsari Dhaba", city: "Delhi", state: "Delhi", pincode: "110024", address: "Lajpat Nagar II", cuisines: ["north-indian", "street-food"], foodTypes: ["veg", "non-veg"], avgCostForTwo: 600, open: "10:00", close: "23:00", delivery: true, pickup: true, about: "Punjabi dhaba food: kulchas, lassi and butter chicken." },
    { name: "Maharaja Thali", city: "Pune", state: "Maharashtra", pincode: "411014", address: "Viman Nagar, Near Phoenix Mall", cuisines: ["north-indian", "south-indian"], foodTypes: ["veg", "jain"], avgCostForTwo: 500, open: "11:00", close: "22:30", delivery: true, pickup: true, about: "Unlimited vegetarian thali, Jain options on request." },
];

const ownerNames = [
    "Ravi Shah", "Lakshmi Iyer", "Wei Chen", "Marco D'Souza", "Carlos Mehta", "Syed Ahmed", "Pooja Desai",
    "Anil Naik", "Rohit Menon", "Neha Kulkarni", "Gurpreet Singh", "Suresh Rao", "Farhan Qureshi", "Ananya Joshi",
    "Imran Siddiqui", "Karthik Reddy", "Sunita Patil", "Vikram Reddy", "Harpreet Kaur", "Meera Pawar",
];
const customerNames = [
    "Aarav Sharma", "Diya Patel", "Vihaan Gupta", "Ananya Nair", "Aditya Verma", "Ishita Rao", "Rohan Mehta",
    "Saanvi Kapoor", "Arjun Reddy", "Kavya Menon", "Kabir Singh", "Myra Joshi", "Reyansh Iyer", "Aadhya Bose",
    "Vivaan Malhotra", "Anika Desai", "Krish Pillai", "Navya Shetty", "Ayaan Khan", "Riya Chopra",
];

// ------------------------------------------------------------------- helpers
const slugify = (text: string) =>
    text.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const pad = (n: number) => String(n).padStart(2, "0");
const phone = (n: number) => String(9000000000 + n * 12345679).slice(0, 10);
const img = (seed: string, w: number, h: number) => `https://picsum.photos/seed/${seed}/${w}/${h}`;

async function seedUser(name: string, email: string, role: "owner" | "customer" | "admin", n: number, passwordHash: string) {
    await User.updateOne(
        { email },
        { $setOnInsert: { name, email, passwordHash, phone: phone(n), role, isActive: true } },
        { upsert: true }
    );
    const user = await User.findOne({ email });
    return user!;
}

async function seedData() {
    try {
        await connectDb();
        const db = mongoose.connection;
        const now = new Date();
        const passwordHash = await bcrypt.hash(PASSWORD, 10);

        // 1. cuisines
        const cuisineCol = db.collection("cuisines");
        const cuisineIds: Record<string, mongoose.Types.ObjectId> = {};
        for (const c of cuisines) {
            await cuisineCol.updateOne(
                { slug: c.slug },
                { $set: { name: c.name, description: c.description, updatedAt: now }, $setOnInsert: { slug: c.slug, createdAt: now } },
                { upsert: true }
            );
            const doc = await cuisineCol.findOne({ slug: c.slug });
            cuisineIds[c.slug] = doc!._id as mongoose.Types.ObjectId;
        }
        console.log(`Cuisines: ${cuisines.length}`);

        // 2. employee, customers
        await seedUser("Priya Employee", `employee@${EMAIL_DOMAIN}`, "admin", 0, passwordHash);
        for (let i = 0; i < 20; i++) {
            await seedUser(customerNames[i], `customer${pad(i + 1)}@${EMAIL_DOMAIN}`, "customer", 100 + i, passwordHash);
        }
        console.log("Employee: 1, Customers: 20");

        // 3. owners + restaurants + menu
        const restaurantCol = db.collection("restaurants");
        const categoryCol = db.collection("categories");
        const itemCol = db.collection("menuitems");
        const cuisineBySlug = Object.fromEntries(cuisines.map((c) => [c.slug, c]));

        let categoryCount = 0;
        let itemCount = 0;

        for (let i = 0; i < restaurants.length; i++) {
            const r = restaurants[i];
            const owner = await seedUser(ownerNames[i], `owner${pad(i + 1)}@${EMAIL_DOMAIN}`, "owner", 200 + i, passwordHash);
            const slug = slugify(r.name);

            await restaurantCol.updateOne(
                { ownerId: owner._id },
                {
                    $set: {
                        ownerId: owner._id,
                        name: r.name,
                        description: r.about,
                        foodTypes: r.foodTypes,
                        cuisineIds: r.cuisines.map((s) => cuisineIds[s]),
                        phone: phone(300 + i),
                        email: `hello@${slug}.example.com`,
                        addressLine: r.address,
                        city: r.city,
                        state: r.state,
                        pincode: r.pincode,
                        openingTime: r.open,
                        closingTime: r.close,
                        avgCostForTwo: r.avgCostForTwo,
                        deliveryAvailable: r.delivery,
                        pickupAvailable: r.pickup,
                        logoUrl: img(`${slug}-logo`, 200, 200),
                        coverImageUrl: img(`${slug}-cover`, 1200, 500),
                        galleryUrls: [1, 2, 3].map((n) => img(`${slug}-gallery-${n}`, 800, 600)),
                        isActive: true,
                        formKey: "restaurant_onboard",
                        formVersion: 1,
                        updatedAt: now,
                    },
                    $setOnInsert: { createdAt: now },
                },
                { upsert: true }
            );
            const restaurant = await restaurantCol.findOne({ ownerId: owner._id });
            const restaurantId = restaurant!._id;

            // menu: all categories of the main cuisine, first category of the second, plus beverages
            const vegOnly = !r.foodTypes.includes("non-veg") && !r.foodTypes.includes("seafood");
            const groups: { name: string; items: Item[] }[] = [
                ...cuisineBySlug[r.cuisines[0]].categories,
                ...(r.cuisines[1] ? [cuisineBySlug[r.cuisines[1]].categories[0]] : []),
                { name: "Beverages", items: beverages },
            ];

            await categoryCol.deleteMany({ restaurantId });
            await itemCol.deleteMany({ restaurantId });

            let sortOrder = 1;
            for (const group of groups) {
                const items = group.items.filter(([, , isVeg]) => isVeg || !vegOnly);
                if (items.length === 0) continue;

                const category = await categoryCol.insertOne({
                    restaurantId,
                    name: group.name,
                    description: "",
                    sortOrder: sortOrder++,
                    isActive: true,
                    createdAt: now,
                    updatedAt: now,
                });
                categoryCount++;

                await itemCol.insertMany(
                    items.map(([name, price, isVeg]) => ({
                        restaurantId,
                        categoryId: category.insertedId,
                        name,
                        description: `${name}, freshly prepared at ${r.name}.`,
                        price,
                        isVeg,
                        isAvailable: true,
                        imageUrl: img(`${slug}-${slugify(name)}`, 400, 300),
                        formKey: "menu_item_upsert",
                        formVersion: 1,
                        createdAt: now,
                        updatedAt: now,
                    }))
                );
                itemCount += items.length;
            }
        }
        console.log(`Owners: 20, Restaurants: ${restaurants.length}, Categories: ${categoryCount}, Menu items: ${itemCount}`);

        console.log("\nLogin accounts (password for all: " + PASSWORD + ")");
        console.log(`  employee:  employee@${EMAIL_DOMAIN}`);
        console.log(`  owners:    owner01@${EMAIL_DOMAIN} ... owner20@${EMAIL_DOMAIN}`);
        console.log(`  customers: customer01@${EMAIL_DOMAIN} ... customer20@${EMAIL_DOMAIN}`);
        process.exit(0);
    } catch (error) {
        console.error("Error seeding data:", error);
        process.exit(1);
    }
}

seedData();
