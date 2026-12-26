import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";

for (const envFile of [".env.local", ".env.development.local", ".env"]) {
  const fullPath = path.resolve(envFile);
  if (fs.existsSync(fullPath) && typeof process.loadEnvFile === "function") {
    process.loadEnvFile(fullPath);
  }
}

async function main() {
  if (!process.env.DATABASE_URL || !process.env.DATABASE_URL.trim()) {
    console.error(
      "FAIL: DATABASE_URL is not configured. Populate .env.local with your Supabase PostgreSQL connection string before running db:verify."
    );
    process.exit(1);
  }

  const prisma = new PrismaClient();
  const suffix = Date.now().toString();
  const ownerId = `verify-owner-${suffix}`;
  const outsiderId = `verify-outsider-${suffix}`;

  try {
    console.log("1. Testing PostgreSQL connectivity...");
    await prisma.$queryRaw`SELECT 1`;
    console.log("   OK: Database responded to SELECT 1.");

    console.log("2. Creating verification users...");
    const owner = await prisma.user.create({
      data: {
        id: ownerId,
        email: `verify-owner-${suffix}@tripme.test`,
        name: "Verify Owner",
      },
    });
    const outsider = await prisma.user.create({
      data: {
        id: outsiderId,
        email: `verify-outsider-${suffix}@tripme.test`,
        name: "Verify Outsider",
      },
    });
    assert.equal(owner.id, ownerId);

    console.log("3. Creating trip with destination, day, activity, and member...");
    const trip = await prisma.trip.create({
      data: {
        ownerId: owner.id,
        title: "Verify DB Trip — Kerala",
        startingLocation: "Vizianagaram",
        destination: "Kerala",
        startDate: new Date("2026-12-28T00:00:00.000Z"),
        endDate: new Date("2026-12-31T00:00:00.000Z"),
        budget: 40000,
        currency: "INR",
        travelers: 4,
        transportMode: "train",
        preferences: { interests: ["waterfalls", "nature"] },
        members: {
          create: { userId: owner.id, role: "OWNER" },
        },
        destinations: {
          create: {
            name: "Munnar",
            latitude: 10.0889,
            longitude: 77.0595,
            category: "nature",
            orderIndex: 0,
          },
        },
        days: {
          create: {
            dayNumber: 1,
            date: new Date("2026-12-28T00:00:00.000Z"),
            title: "Arrival & Tea Hills",
            activities: {
              create: {
                title: "Eravikulam National Park",
                type: "adventure",
                startTime: "09:00 AM",
                duration: 150,
                estimatedCost: 800,
                orderIndex: 0,
              },
            },
          },
        },
      },
    });

    console.log("4. Retrieving trip and nested itinerary...");
    const retrieved = await prisma.trip.findUnique({
      where: { id: trip.id },
      include: {
        destinations: true,
        days: { include: { activities: true } },
        members: true,
      },
    });
    assert.ok(retrieved, "Trip should exist");
    assert.equal(retrieved.days.length, 1);
    assert.equal(retrieved.days[0].activities.length, 1);
    assert.equal(retrieved.destinations.length, 1);

    console.log("5. Persisting decimal expense...");
    const expense = await prisma.expense.create({
      data: {
        tripId: trip.id,
        userId: owner.id,
        category: "FOOD",
        amount: 1250.75,
        description: "Group Kerala Sadya lunch",
      },
    });
    assert.equal(Number(expense.amount), 1250.75);

    console.log("6. Verifying ownership isolation...");
    const outsiderTrips = await prisma.trip.findMany({
      where: {
        id: trip.id,
        OR: [
          { ownerId: outsider.id },
          { members: { some: { userId: outsider.id } } },
        ],
      },
    });
    assert.equal(outsiderTrips.length, 0, "Outsider must have zero access");

    console.log("SUCCESS: All live PostgreSQL verification checks passed.");
  } finally {
    await prisma.user
      .deleteMany({ where: { id: { in: [ownerId, outsiderId] } } })
      .catch(() => {});
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("Database verification failed:", err);
  process.exit(1);
});
