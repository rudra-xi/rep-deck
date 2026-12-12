"use server";

import { and, desc, eq } from "drizzle-orm";
import { getCurrentUser } from "@/actions/auth";
import { db } from "@/db";
import {
	workoutSessions,
	workoutSets,
} from "@/db/schema";
import { toCapitalized } from "@/lib/to-capitalized";

export async function getPersonalRecords(exerciseName: string) {
	try {
		const { dbUser } = await getCurrentUser();
		if (!dbUser) return null;

		const capitalizedName = toCapitalized(exerciseName);

		const prs = await db
			.select({
				id: workoutSets.id,
				weight: workoutSets.weight,
				reps: workoutSets.reps,
				rpe: workoutSets.rpe,
				date: workoutSessions.date,
			})
			.from(workoutSets)
			.innerJoin(
				workoutSessions,
				eq(workoutSets.sessionId, workoutSessions.id),
			)
			.where(
				and(
					eq(workoutSessions.userId, dbUser.id),
					eq(workoutSets.exerciseName, capitalizedName),
					eq(workoutSets.isPR, true),
				),
			)
			.orderBy(desc(workoutSets.weight), desc(workoutSets.reps));

		return prs.map((pr) => {
			const isBodyweight = Number(pr.weight) <= 0;
			return {
				...pr,
				formatted: isBodyweight
					? `BW × ${pr.reps}${pr.rpe ? ` @ rpe ${pr.rpe}` : ""}`
					: `${pr.weight}kg × ${pr.reps}${pr.rpe ? ` @ rpe ${pr.rpe}` : ""}`,
				date: pr.date.toLocaleDateString(),
			};
		});
	} catch (error) {
		console.error("Error fetching personal records:", error);
		return null;
	}
}
