
import "dotenv/config";
import { prisma } from "../src/config/database.js";

try {
  const event = await prisma.event.findUnique({
    where: { slug: "project-unknown-2026" },
    select: { id: true }
  });

  if (!event) throw new Error("Event not found");

  const result = await prisma.challenge.updateMany({
    where: {
      eventId: event.id,
      slug: "challenge-1",
      status: "DRAFT"
    },
    data: {
      status: "PUBLISHED",
      publishedAt: new Date()
    }
  });

  if (result.count !== 1) {
    throw new Error(
      "Mission 1 was not updated. Check whether it exists and its current status."
    );
  }

  console.log("Mission 1 published successfully.");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
