// Shared Goenkara brand and menu data.
// Both the customer page and vendor dashboard import this file so the site stays in sync.

export const SITE_URL = "https://replace-with-your-domain.example";
export const VENDOR_ID = "goenkara-food-cart";
export const BRAND_NAME = "Goenkara Food Cart";
export const BRAND_SHORT_NAME = "Goenkara";
export const INSTAGRAM_URL = "https://www.instagram.com/goenkaraa/";
export const ADDRESS_LINE = "Near Guirim Cross, Bardez, Guirim, Mapusa, Goa 403507";

export const DEFAULT_PROFILE = {
  contentVersion: "goenkara-v1",
  cartName: BRAND_NAME,
  location: ADDRESS_LINE,
  upiId: "update-your-upi@bank",
  autoExpireMinutes: 10,
  instagramUrl: INSTAGRAM_URL,
  address: ADDRESS_LINE
};

export const DEFAULT_MENU = [
  { id: "1", name: "Poe / Hot Bread Shawarma", emoji: "🌯", price: 80, category: "Classic Shawarma", veg: false, desc: "Goan poe bread filled with juicy grilled chicken shawarma and house sauces.", available: true },
  { id: "2", name: "Normal Shawarma", emoji: "🌯", price: 80, category: "Classic Shawarma", veg: false, desc: "Our signature chicken shawarma wrap with fresh vegetables and creamy garlic sauce.", available: true },
  { id: "3", name: "Spicy Shawarma", emoji: "🌶", price: 90, category: "Classic Shawarma", veg: false, desc: "Chicken shawarma wrap finished with extra spice and bold homemade sauce.", available: true },
  { id: "4", name: "Peri Peri Shawarma", emoji: "🔥", price: 100, category: "Classic Shawarma", veg: false, desc: "Freshly grilled peri peri chicken shawarma wrap with a fiery kick.", available: true },
  { id: "5", name: "BBQ Shawarma", emoji: "🍗", price: 100, category: "Classic Shawarma", veg: false, desc: "Smoky BBQ chicken shawarma with crunchy veggies and rich sauce.", available: true },
  { id: "6", name: "Only Chicken Shawarma", emoji: "🍗", price: 100, category: "Classic Shawarma", veg: false, desc: "Protein-packed shawarma loaded with grilled chicken and sauces, no salad filling.", available: true },
  { id: "7", name: "Cheese Shawarma", emoji: "🧀", price: 100, category: "Classic Shawarma", veg: false, desc: "Classic chicken shawarma wrap layered with melty cheese.", available: true },
  { id: "8", name: "Jalapeno Shawarma", emoji: "🌶", price: 110, category: "Classic Shawarma", veg: false, desc: "Chicken shawarma wrap with jalapenos for extra crunch and heat.", available: true },
  { id: "9", name: "Open Plate Shawarma", emoji: "🍽", price: 130, category: "Open Plate", veg: false, desc: "Open shawarma plate with grilled chicken, veggies, fries, and signature sauces.", available: true },
  { id: "10", name: "Open Plate Shawarma BBQ / Peri Peri", emoji: "🍽", price: 150, category: "Open Plate", veg: false, desc: "Loaded open plate shawarma with your choice of BBQ or peri peri flavor.", available: true },
  { id: "11", name: "Paneer Shawarma", emoji: "🥙", price: 80, category: "Veg Shawarma", veg: true, desc: "Fresh paneer shawarma wrap with authentic spices and creamy sauces.", available: true },
  { id: "12", name: "Paneer Cheese Shawarma", emoji: "🧀", price: 100, category: "Veg Shawarma", veg: true, desc: "Paneer shawarma wrap upgraded with melted cheese and fresh fillings.", available: true },
  { id: "13", name: "French Fries", emoji: "🍟", price: 90, category: "Sides", veg: true, desc: "Hot crispy fries served fresh for takeaway.", available: true },
  { id: "14", name: "Peri Peri French Fries", emoji: "🍟", price: 100, category: "Sides", veg: true, desc: "Crispy fries tossed in our spicy peri peri seasoning.", available: true },
  { id: "15", name: "Cup Shawarma", emoji: "🥤", price: 100, category: "Special Shawarma", veg: false, desc: "Layered cup shawarma with grilled chicken, fries, veggies, and sauces.", available: true },
  { id: "16", name: "Cup Shawarma BBQ / Peri Peri", emoji: "🥤", price: 110, category: "Special Shawarma", veg: false, desc: "Special cup shawarma with a BBQ or peri peri flavor finish.", available: true }
];
