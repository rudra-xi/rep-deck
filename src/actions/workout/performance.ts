"use server";

import { and, desc, eq, inArray } from "drizzle-orm";
import { getCurrentUser } from "@/actions/auth";
import { db } from "@/db";
import {
	workoutSessions,
	workoutSets,
} from "@/db/schema";
import { toCapitalized } from "@/lib/to-capitalized";
import type { ExercisePerformanceSummary } from "@/types/workout-log";

export async function getExercisePerformanceHistory(
	exerciseName: string,
): Promise<ExercisePerformanceSummary | null> {
	try {
		const { dbUser } = await getCurrentUser();
		if (!dbUser) return null;

		const normalizedExerciseName = toCapitalized(exerciseName);

		const allSets = await db
			.select({
				sessionId: workoutSessions.id,
				weight: workoutSets.weight,
				reps: workoutSets.reps,
				rpe: workoutSets.rpe,
				notes: workoutSets.notes,
				isPR: workoutSets.isPR,
				createdAt: workoutSets.createdAt,
			})
			.from(workoutSets)
			.innerJoin(
				workoutSessions,
				eq(workoutSets.sessionId, workoutSessions.id),
			)
			.where(
				and(
					eq(workoutSessions.userId, dbUser.id),
					eq(workoutSets.exerciseName, normalizedExerciseName),
				),
			)
			.orderBy(desc(workoutSessions.date), desc(workoutSets.createdAt));

		if (!allSets.length) return null;

		const formatSet = (set: {
			weight: number;
			reps: number;
			rpe?: number | null;
		}) => {
			const load = Number(set.weight) <= 0 ? "BW" : set.weight;
			return `${load} × ${set.reps}${set.rpe ? ` @ rpe ${set.rpe}` : ""}`;
		};

		const latestSessionId = allSets[0].sessionId;
		const lastSessionSets = allSets.filter(
			(set) => set.sessionId === latestSessionId,
		);

		const lastNoteSet = allSets.find(
			(set) => set.notes !== null && set.notes.trim() !== "",
		);

		const lastBestSet = lastSessionSets.reduce((prev, current) => {
			if (current.weight > prev.weight) return current;
			if (current.weight === prev.weight && current.reps > prev.reps)
				return current;
			return prev;
		}, lastSessionSets[0]);

		const overallBestSet = allSets.reduce((prev, current) => {
			if (current.weight > prev.weight) return current;
			if (current.weight === prev.weight && current.reps > prev.reps)
				return current;
			return prev;
		}, allSets[0]);

		const isPR = allSets.some((set) => set.isPR === true);

		return {
			lastBest: {
				weight: lastBestSet.weight,
				reps: lastBestSet.reps,
				rpe: lastBestSet.rpe,
				formatted: formatSet(lastBestSet),
			},
			overallBest: {
				weight: overallBestSet.weight,
				reps: overallBestSet.reps,
				rpe: overallBestSet.rpe,
				formatted: formatSet(overallBestSet),
			},
			lastNote: lastNoteSet?.notes ?? null,
			isPR,
		};
	} catch (error) {
		console.error("Error fetching exercise performance history:", error);
		return null;
	}
}

export async function getExercisePerformanceBatch(
	exerciseNames: string[],
): Promise<Record<string, ExercisePerformanceSummary | null>> {
	try {
		const { dbUser } = await getCurrentUser();
		if (!dbUser || exerciseNames.length === 0) return {};

		const normalizedNames = exerciseNames.map((n) => toCapitalized(n));

		const allSets = await db
			.select({
				exerciseName: workoutSets.exerciseName,
				sessionId: workoutSessions.id,
				sessionDate: workoutSessions.date,
				weight: workoutSets.weight,
				reps: workoutSets.reps,
				rpe: workoutSets.rpe,
				notes: workoutSets.notes,
				isPR: workoutSets.isPR,
				createdAt: workoutSets.createdAt,
			})
			.from(workoutSets)
			.innerJoin(
				workoutSessions,
				eq(workoutSets.sessionId, workoutSessions.id),
			)
			.where(
				and(
					eq(workoutSessions.userId, dbUser.id),
					inArray(workoutSets.exerciseName, normalizedNames),
				),
			)
			.orderBy(desc(workoutSessions.date), desc(workoutSets.createdAt));

		const grouped = new Map<string, typeof allSets>();
		for (const set of allSets) {
			let bucket = grouped.get(set.exerciseName);
			if (!bucket) {
				bucket = [];
				grouped.set(set.exerciseName, bucket);
			}
			bucket.push(set);
		}

		const formatSet = (set: {
			weight: number;
			reps: number;
			rpe?: number | null;
		}) => {
			const load = Number(set.weight) <= 0 ? "BW" : set.weight;
			return `${load} × ${set.reps}${set.rpe ? ` @ rpe ${set.rpe}` : ""}`;
		};

		const result: Record<string, ExercisePerformanceSummary | null> = {};

		for (const name of normalizedNames) {
			const sets = grouped.get(name);
			if (!sets || sets.length === 0) {
				result[name] = null;
				continue;
			}

			const latestSessionId = sets[0].sessionId;
			const lastSessionSets = sets.filter(
				(s) => s.sessionId === latestSessionId,
			);

			const lastNoteSet = sets.find(
				(s) => s.notes !== null && s.notes.trim() !== "",
			);

			const lastBestSet = lastSessionSets.reduce((prev, cur) => {
				if (cur.weight > prev.weight) return cur;
				if (cur.weight === prev.weight && cur.reps > prev.reps)
					return cur;
				return prev;
			}, lastSessionSets[0]);

			const overallBestSet = sets.reduce((prev, cur) => {
				if (cur.weight > prev.weight) return cur;
				if (cur.weight === prev.weight && cur.reps > prev.reps)
					return cur;
				return prev;
			}, sets[0]);

			result[name] = {
				lastBest: {
					weight: lastBestSet.weight,
					reps: lastBestSet.reps,
					rpe: lastBestSet.rpe,
					formatted: formatSet(lastBestSet),
				},
				overallBest: {
					weight: overallBestSet.weight,
					reps: overallBestSet.reps,
					rpe: overallBestSet.rpe,
					formatted: formatSet(overallBestSet),
				},
				lastNote: lastNoteSet?.notes ?? null,
				isPR: sets.some((s) => s.isPR === true),
			};
		}

		return result;
	} catch (error) {
		console.error("Error fetching exercise performance batch:", error);
		return {};
	}
}

export async function getLastExercisePerformance(exerciseName: string) {
	const history = await getExercisePerformanceHistory(exerciseName);
	return history?.lastBest?.formatted ?? null;
}
