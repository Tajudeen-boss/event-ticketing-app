import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.event.upsert({
    where: { id: "evt_001" },
    update: {},
    create: {
      id: "evt_001",
      name: "Tech Innovators Conference 2026",
      description:
        "A conference bringing together developers, founders, and tech enthusiasts.",
      date: new Date("2026-05-15T10:00:00"),
      location: "Lagos, Nigeria",
      maxAttendees: 300,
      ticketPrice: 15000,
    },
  });

  console.log("✅ Seed completed (idempotent)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
