import { prisma } from "../src/lib/prisma";

// Makes an existing user an admin (or a normal customer again).
// Run it from the server folder:
//   npm run admin:make -- someone@example.com
//   npm run admin:make -- someone@example.com customer
// Admins can ONLY be made here, on the server computer. There is no way to do it from the website.
async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  const role = process.argv[3]?.toLowerCase() === "customer" ? "CUSTOMER" : "ADMIN";

  if (!email) {
    console.error("Usage: npm run admin:make -- email@example.com [customer]");
    process.exitCode = 1;
    return;
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.error(`No user with the email ${email}. Register on the website first.`);
    process.exitCode = 1;
    return;
  }

  await prisma.user.update({ where: { id: user.id }, data: { role } });
  console.log(`${user.email} is now ${role === "ADMIN" ? "an ADMIN" : "a CUSTOMER"}.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
