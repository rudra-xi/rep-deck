"use server";

import { format, subDays } from "date-fns";
import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { getCurrentUser } from "@/actions/auth";
import { db } from "@/db";
import {
	programDayTemplates,
	programTemplates,
	workoutSessions,
	workoutSets,
} from "@/db/schema";
import { toCapitalized } from "@/lib/to-capitalized";

export async function getRecentSessions(limit = 5) {
	try {
		const { dbUser } = await getCurrentUser();
		if (!dbUser) return [];

		const sessions = await db
			.select({
				id: workoutSessions.id,
				date: workoutSessions.date,
				programId: workoutSessions.programId,
				dayIndex: workoutSessions.dayIndex,
			})
			.from(workoutSessions)
			.where(eq(workoutSessions.userId, dbUser.id))
			.orderBy(desc(workoutSessions.date))
			.limit(limit);

		if (sessions.length === 0) return [];

		const sessionIds = sessions.map((s) => s.id);

		const allSets = await db
			.select()
			.from(workoutSets)
			.where(inArray(workoutSets.sessionId, sessionIds));

		const programIds = Array.from(
			new Set(
				sessions
					.map((s) => s.programId)
					.filter((id): id is string => id != null),
			),
		);

		const dayRows = programIds.length
			? await db
					.select({
						programId: programDayTemplates.programId,
						dayIndex: programDayTemplates.dayIndex,
						label: programDayTemplates.label,
					})
					.from(programDayTemplates)
					.where(inArray(programDayTemplates.programId, programIds))
			: [];

		const dayLabelMap = new Map<string, string>();
		for (const row of dayRows) {
			dayLabelMap.set(
				`${row.programId}:${row.dayIndex}`,
				toCapitalized(row.label),
			);
		}

		const programRows = programIds.length
			? await db
					.select({
						id: programTemplates.id,
						name: programTemplates.name,
					})
					.from(programTemplates)
					.where(inArray(programTemplates.id, programIds))
			: [];

		const programNameMap = new Map<string, string>();
		for (const row of programRows) {
			programNameMap.set(row.id, toCapitalized(row.name));
		}

		return sessions.map((s) => {
			const sets = allSets.filter((set) => set.sessionId === s.id);

			const weightedSets = sets.filter(
				(set) => Number(set.weight ?? 0) > 0,
			);
			const bodyweightSets = sets.filter(
				(set) => Number(set.weight ?? 0) <= 0,
			);

			const totalVolumeKg = weightedSets.reduce(
				(acc, curr) => acc + Number(curr.weight) * (curr.reps ?? 0),
				0,
			);

			const totalReps = bodyweightSets.reduce(
				(acc, curr) => acc + (curr.reps ?? 0),
				0,
			);

			const uniqueExercises = Array.from(
				new Set(sets.map((set) => toCapitalized(set.exerciseName))),
			).slice(0, 3);

			let dayLabel = "Custom";
			if (s.programId != null && s.dayIndex != null) {
				const found = dayLabelMap.get(`${s.programId}:${s.dayIndex}`);
				dayLabel = found ?? `Day ${s.dayIndex}`;
			}

			const programName =
				s.programId != null
					? (programNameMap.get(s.programId) ?? "Workout Session")
					: "Workout Session";

			return {
				id: s.id,
				date: format(new Date(s.date), "EEE, MMM d, yyyy"),
				programName,
				dayLabel,
				keyLiftsSummary:
					uniqueExercises.join(", ") || "No exercises logged",
				totalVolumeKg: Number(totalVolumeKg),
				totalReps,
			};
		});
	} catch (error) {
		console.error("Error fetching recent sessions:", error);
		return [];
	}
}

export async function getTrainingFrequency() {
	try {
		const { dbUser } = await getCurrentUser();
		if (!dbUser) return [];

		const twelveWeeksAgo = subDays(new Date(), 84);

		const queryResult = await db
			.select({
				dayNum: sql<number>`EXTRACT(DOW FROM ${workoutSessions.date})::int`,
				count: sql<number>`COUNT(*)::int`,
			})
			.from(workoutSessions)
			.where(
				and(
					eq(workoutSessions.userId, dbUser.id),
					gte(workoutSessions.date, twelveWeeksAgo),
				),
			)
			.groupBy(sql`EXTRACT(DOW FROM ${workoutSessions.date})`);

		const daysMap = [
			{ day: "Sun", dow: 0 },
			{ day: "Mon", dow: 1 },
			{ day: "Tue", dow: 2 },
			{ day: "Wed", dow: 3 },
			{ day: "Thu", dow: 4 },
			{ day: "Fri", dow: 5 },
			{ day: "Sat", dow: 6 },
		];

		return daysMap.map(({ day, dow }) => {
			const match = queryResult.find((row) => row.dayNum === dow);
			return {
				day,
				sessions: match ? match.count : 0,
			};
		});
	} catch (error) {
		console.error("Error fetching training frequency:", error);
		return [];
	}
}
