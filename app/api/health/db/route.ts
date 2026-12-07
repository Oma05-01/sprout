import { NextResponse } from "next/server";
import { getDb } from "../../../../lib/mongodb";

export async function GET() {
  try {
    const db = await getDb();

    await db.command({ ping: 1 });

    return NextResponse.json({
      ok: true,
      service: "database",
      status: "connected",
      database: db.databaseName,
    });
  } catch (error) {
    const details =
  error instanceof Error
    ? {
        name: error.name,
        message: error.message.replace(
          /mongodb(?:\+srv)?:\/\/\S+/g,
          "[REDACTED MONGODB URI]",
        ),
      }
    : { message: "Unknown error" };

console.error("MongoDB health check failed:", details);

    return NextResponse.json(
      {
        ok: false,
        service: "database",
        status: "disconnected",
      },
      { status: 503 },
    );
  }
}
