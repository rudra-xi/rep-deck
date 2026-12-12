"use server";

import { format, subDays } from "date-fns";
import { and, asc, eq, gte } from "drizzle-orm";
import { getCurrentUser } from "@/actions/auth";
import { db } from "@/db";
import {
	workoutSessions,
	workoutSets,
} from "@/db/schema";
import { type Big4Key, resolveBig4Key } from "@/lib/big4-mapping";
import type { StrengthOverviewPoint } from "@/types";

const calculateEpley1RM = (weight: number, reps: number) => {
	if (reps === 1) return weight;
	return Math.round(weight * (1 + reps / 30));
};

export async function getStrengthOverview(
	timeRange: "2M" | "3M" | "6M" | "1Y",
): Promise<StrengthOverviewPoint[]> {
	try {
		const { dbUser } = await getCurrentUser();
		if (!dbUser) return [];

		const daysMap = { "2M": 60, "3M": 90, "6M": 180, "1Y": 365 };
		const startDate = subDays(new Date(), daysMap[timeRange] || 90);

		const sets = await db
			.select({
				date: workoutSessions.date,
				exerciseName: workoutSets.exerciseName,
				weight: workoutSets.weight,
				reps: workoutSets.reps,
				rpe: workoutSets.rpe,
			})
			.from(workoutSets)
			.innerJoin(
				workoutSessions,
				eq(workoutSets.sessionId, workoutSessions.id),
			)
			.where(
				and(
					eq(workoutSessions.userId, dbUser.id),
					gte(workoutSessions.date, startDate),
				),
			)
			.orderBy(asc(workoutSessions.date));

		const aggregated: Record<
			string,
			Partial<
				Record<
					Big4Key,
					{ weight: number; reps: number; rpe: number | null }
				>
			>
		> = {};

		sets.forEach((set) => {
			const liftKey = resolveBig4Key(set.exerciseName);
			if (!liftKey) return;

			const dateStr = format(new Date(set.date), "MMM d, yyyy");
			const weight = Number(set.weight);
			const reps = set.reps;
			const rpe = set.rpe != null ? Number(set.rpe) : null;

			if (!aggregated[dateStr]) {
				aggregated[dateStr] = {};
			}

			const existing = aggregated[dateStr][liftKey];
			if (
				!existing ||
				weight > existing.weight ||
				(weight === existing.weight && reps > existing.reps)
			) {
				aggregated[dateStr][liftKey] = { weight, reps, rpe };
			}
		});

		return Object.entries(aggregated)
			.map(([date, lifts]): StrengthOverviewPoint => {
				const point: StrengthOverviewPoint = { date };
				(Object.keys(lifts) as Big4Key[]).forEach((liftKey) => {
					const entry = lifts[liftKey];
					if (!entry) return;
					point[liftKey] = entry.weight;
					point[`${liftKey}Reps`] = entry.reps;
					point[`${liftKey}Rpe`] = entry.rpe;
				});
				return point;
			})
			.sort(
				(a, b) =>
					new Date(a.date).getTime() - new Date(b.date).getTime(),
			);
	} catch (error) {
		console.error("Error fetching strength overview:", error);
		return [];
	}
}

export async function getLiftDetails(
	liftType: "bench" | "squat" | "deadlift" | "ohp",
) {
	try {
		const { dbUser } = await getCurrentUser();
		if (!dbUser) return [];

		const sets = await db
			.select({
				date: workoutSessions.date,
				weight: workoutSets.weight,
				reps: workoutSets.reps,
				isPR: workoutSets.isPR,
				exerciseName: workoutSets.exerciseName,
			})
			.from(workoutSets)
			.innerJoin(
				workoutSessions,
				eq(workoutSets.sessionId, workoutSessions.id),
			)
			.where(eq(workoutSessions.userId, dbUser.id))
			.orderBy(asc(workoutSessions.date));

		const filteredSets = sets.filter(
			(s) => resolveBig4Key(s.exerciseName) === liftType,
		);

		const grouped: Record<
			string,
			{
				weight: number;
				estimated1RM: number;
				isPR: boolean;
				date: string;
			}
		> = {};

		filteredSets.forEach((s) => {
			const dateStr = format(new Date(s.date), "MMM d, yyyy");
			const weight = Number(s.weight);
			const e1rm = calculateEpley1RM(weight, s.reps);

			if (!grouped[dateStr]) {
				grouped[dateStr] = {
					date: dateStr,
					weight,
					estimated1RM: e1rm,
					isPR: Boolean(s.isPR),
				};
			} else {
				grouped[dateStr].weight = Math.max(
					grouped[dateStr].weight,
					weight,
				);
				grouped[dateStr].estimated1RM = Math.max(
					grouped[dateStr].estimated1RM,
					e1rm,
				);
				if (s.isPR) grouped[dateStr].isPR = true;
			}
		});

		return Object.values(grouped).sort(
			(a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
		);
	} catch (error) {
		console.error("Error fetching lift details:", error);
		return [];
	}
}
