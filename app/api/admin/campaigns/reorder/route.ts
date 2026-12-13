import { NextResponse } from "next/server";
import { z } from "zod";

import { getDb, mongoClient } from "../../../../../lib/mongodb";
import { invalidatePublicContent } from "../../../../../lib/invalidate-public-content";
import { authorizeCampaignRequest } from "../../../../../lib/admin-api";

const ReorderSchema = z.object({
  slug: z.string().trim().min(1),
  direction: z.enum(["up", "down"]),
}).strict();

export async function POST(request: Request) {
  try {
    const access = await authorizeCampaignRequest(request, "update");

    if (!access.authorized) {
      return access.response;
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { ok: false, error: "Request body must contain valid JSON." },
        { status: 400 },
      );
    }

    const validation = ReorderSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          ok: false,
          error: "Invalid ordering request.",
          issues: validation.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 },
      );
    }

    const { slug, direction } = validation.data;
    const db = await getDb();
    const collection = db.collection("campaigns");
    const session = mongoClient.startSession();

    let outcome: {
      moved: boolean;
      slug: string;
      displayOrder?: number;
      message?: string;
    } = {
      moved: false,
      slug,
    };

    try {
      await session.withTransaction(async () => {
        const campaigns = await collection
          .find(
            {},
            {
              projection: {
                _id: 0,
                slug: 1,
                displayOrder: 1,
                createdAt: 1,
              },
              session,
            },
          )
          .sort({ displayOrder: 1, createdAt: 1, slug: 1 })
          .toArray();

        const currentIndex = campaigns.findIndex(
          (campaign) => campaign.slug === slug,
        );

        if (currentIndex < 0) {
          throw new Error("CAMPAIGN_NOT_FOUND");
        }

        const adjacentIndex =
          direction === "up" ? currentIndex - 1 : currentIndex + 1;

        if (adjacentIndex < 0 || adjacentIndex >= campaigns.length) {
          outcome = {
            moved: false,
            slug,
            displayOrder: currentIndex,
            message: "Campaign is already at that end of the list.",
          };
          return;
        }

        const reordered = [...campaigns];
        [reordered[currentIndex], reordered[adjacentIndex]] = [
          reordered[adjacentIndex],
          reordered[currentIndex],
        ];

        const updatedAt = new Date();

        await collection.bulkWrite(
          reordered.map((campaign, index) => ({
            updateOne: {
              filter: { slug: campaign.slug },
              update: {
                $set: {
                  displayOrder: index,
                  updatedAt,
                },
              },
            },
          })),
          { session, ordered: true },
        );

        outcome = {
          moved: true,
          slug,
          displayOrder: adjacentIndex,
        };
      });
    } finally {
      await session.endSession();
    }

    if (outcome.moved) {
      invalidatePublicContent();
    }

    return NextResponse.json({
      ok: true,
      data: outcome,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "CAMPAIGN_NOT_FOUND"
    ) {
      return NextResponse.json(
        { ok: false, error: "Campaign not found." },
        { status: 404 },
      );
    }

    console.error(
      "Campaign reorder failed:",
      error instanceof Error ? error.name : "Unknown error",
    );

    return NextResponse.json(
      { ok: false, error: "Unable to reorder campaigns." },
      { status: 500 },
    );
  }
}
