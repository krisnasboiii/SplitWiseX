import bcrypt from "bcryptjs";
import prisma from "../src/config/db.js";

async function main() {
  console.log("Seeding demo users...");

  const defaultPassword = "Password@123";
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(defaultPassword, salt);

  const demoUsers = [
    {
      fullName: "Arjun Mehta",
      username: "arjun",
      email: "arjun@splitwisex.dev",
      initials: "AM",
      phone: "+91 98765 43210",
      passwordHash,
    },
    {
      fullName: "Maya Lin",
      username: "maya",
      email: "maya@splitwisex.dev",
      initials: "ML",
      phone: "+91 98765 43211",
      passwordHash,
    },
    {
      fullName: "Rahul Sharma",
      username: "rahul",
      email: "rahul@splitwisex.dev",
      initials: "RS",
      phone: "+91 98765 43212",
      passwordHash,
    },
    {
      fullName: "Priya Nair",
      username: "priya",
      email: "priya@splitwisex.dev",
      initials: "PN",
      phone: "+91 98765 43213",
      passwordHash,
    },
  ];

  for (const u of demoUsers) {
    const user = await prisma.user.upsert({
      where: { username: u.username },
      update: {
        passwordHash: u.passwordHash,
        fullName: u.fullName,
        email: u.email,
      },
      create: u,
    });
    console.log(`- Seeded user: ${user.fullName} (@${user.username})`);
  }

  console.log("Seeding complete! All accounts password: Password@123");
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error("Seed error:", e);
  await prisma.$disconnect();
  process.exit(1);
});
