"use server";

import { and, desc, eq } from "drizzle-orm";
import { getCurrentUser } from "@/actions/auth";
import { db } from "@/db";
import {
	workoutSessions,
} from "@/db/schema";

export async function getLastSessionNote(
	programId: string,
	dayIndex: number,
): Promise<string | null> {
	try {
		const { dbUser } = await getCurrentUser();
		if (!dbUser) return null;

		const [lastSession] = await db
			.select({
				notes: workoutSessions.notes,
			})
			.from(workoutSessions)
			.where(
				and(
					eq(workoutSessions.userId, dbUser.id),
					eq(workoutSessions.programId, programId),
					eq(workoutSessions.dayIndex, dayIndex),
				),
			)
			.orderBy(desc(workoutSessions.date))
			.limit(1);

		return lastSession?.notes ?? null;
	} catch (error) {
		console.error("Error fetching last session note:", error);
		return null;
	}
}
