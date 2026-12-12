"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
	workoutSessions,
	workoutSets,
} from "@/db/schema";

export async function checkIfPR(
	userId: string,
	exerciseName: string,
	weight: number,
	reps: number,
): Promise<boolean> {
	const isBodyweight = weight <= 0;

	const previousSets = await db
		.select({
			weight: workoutSets.weight,
			reps: workoutSets.reps,
		})
		.from(workoutSets)
		.innerJoin(
			workoutSessions,
			eq(workoutSets.sessionId, workoutSessions.id),
		)
		.where(
			and(
				eq(workoutSessions.userId, userId),
				eq(workoutSets.exerciseName, exerciseName),
			),
		);

	if (previousSets.length === 0) return true;

	if (isBodyweight) {
		const previousBodyweightReps = previousSets
			.filter((s) => Number(s.weight) <= 0)
			.map((s) => s.reps);

		if (previousBodyweightReps.length === 0) return true;

		const maxReps = Math.max(...previousBodyweightReps);
		return reps > maxReps;
	}

	const previousWeightedE1RM = previousSets
		.filter((s) => Number(s.weight) > 0)
		.map((s) => Number(s.weight) * (1 + s.reps / 30));

	if (previousWeightedE1RM.length === 0) return true;

	const current1RM = weight * (1 + reps / 30);
	const maxPrevious1RM = Math.max(...previousWeightedE1RM);

	return current1RM > maxPrevious1RM;
}
