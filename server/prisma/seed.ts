import { prisma } from "../src/lib/prisma";

// Sample data. Prices are in AED.
const categories = ["Electronics", "Fashion", "Home", "Beauty"];

const products = [
  { name: "Wireless Headphones", category: "Electronics", price: 249, description: "Over-ear headphones with deep bass and 30 hours of battery." },
  { name: "Smart Watch", category: "Electronics", price: 399, description: "Tracks steps, sleep and heart rate. Water resistant." },
  { name: "Bluetooth Speaker", category: "Electronics", price: 129, description: "Small speaker with clear sound for the home or the beach." },
  { name: "Cotton T-Shirt", category: "Fashion", price: 59, description: "Soft everyday t-shirt made of 100% cotton." },
  { name: "Running Sneakers", category: "Fashion", price: 219, description: "Light sneakers with a cushioned sole for daily runs." },
  { name: "Leather Backpack", category: "Fashion", price: 289, description: "Roomy backpack with a padded pocket for a 15 inch laptop." },
  { name: "Ceramic Coffee Mug", category: "Home", price: 29, description: "Hand-glazed mug that keeps your coffee warm longer." },
  { name: "Desk Lamp", category: "Home", price: 79, description: "Adjustable LED lamp with three brightness levels." },
  { name: "Face Serum", category: "Beauty", price: 99, description: "Light daily serum with vitamin C for brighter skin." },
  { name: "Scented Candle", category: "Beauty", price: 45, description: "Soy wax candle with a calm vanilla and cedar scent." },
];

async function main() {
  // Safe to run twice: if products already exist, do nothing.
  if ((await prisma.product.count()) > 0) {
    console.log("Products already exist. Seed skipped.");
    return;
  }

  // Create the categories first, one by one, so their ids are in a fixed order.
  const byName = new Map<string, number>();
  for (const name of categories) {
    const row = await prisma.category.upsert({ where: { name }, update: {}, create: { name } });
    byName.set(name, row.id);
  }

  // Then the products, in the same order as the list above (ids 1 to 10).
  for (const p of products) {
    await prisma.product.create({
      data: { name: p.name, description: p.description, price: p.price, categoryId: byName.get(p.category)! },
    });
  }
  console.log(`Seeded ${categories.length} categories and ${products.length} products.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
