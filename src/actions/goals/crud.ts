"use server";

import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/actions/auth";
import { db } from "@/db";
import {
	bodyMeasurements,
	userGoals,
	workoutSessions,
	workoutSets,
} from "@/db/schema";
import { type Big4Key, resolveBig4Key } from "@/lib/big4-mapping";
import type {
	Goal,
	GoalDirection,
	GoalMetricKey,
	GoalTargetType,
	GoalWithProgress,
	MeasurementKey,
} from "@/types/goals";

async function requireAuth() {
	const { dbUser } = await getCurrentUser();
	return dbUser;
}

function toGoal(row: typeof userGoals.$inferSelect): Goal {
	return {
		id: row.id,
		title: row.title,
		targetType: row.targetType as GoalTargetType,
		metricKey: (row.metricKey as GoalMetricKey | null) ?? null,
		startingValue: Number(row.startingValue),
		targetValue: Number(row.targetValue),
		direction: row.direction as GoalDirection,
		targetDate: row.targetDate ? row.targetDate.toISOString() : null,
		completedAt: row.completedAt ? row.completedAt.toISOString() : null,
		createdAt: row.createdAt.toISOString(),
	};
}

function progressPercent(
	start: number,
	current: number,
	target: number,
): number {
	const span = target - start;
	if (span === 0) return 100;
	const pct = ((current - start) / span) * 100;
	return Math.max(0, Math.min(100, Math.round(pct)));
}

// Maps a measurement key to the DB column name on bodyMeasurements.
const MEASUREMENT_FIELD: Record<
	MeasurementKey,
	keyof typeof bodyMeasurements.$inferSelect
> = {
	arms: "armsIn",
	forearms: "forearmsIn",
	thighs: "thighsIn",
	chest: "chestIn",
	waist: "waistIn",
	hips: "hipsIn",
};

export async function getGoals(): Promise<GoalWithProgress[]> {
	const user = await requireAuth();
	if (!user) return [];

	const rows = await db
		.select()
		.from(userGoals)
		.where(eq(userGoals.userId, user.id))
		.orderBy(desc(userGoals.createdAt));

	if (rows.length === 0) return [];

	const needsLift = rows.some((r) => r.targetType === "lift");
	const needsBodyweight = rows.some((r) => r.targetType === "bodyweight");
	const needsMeasurement = rows.some((r) => r.targetType === "measurement");

	// Current best e1RM per Big4 lift.
	const bestByLift: Partial<Record<Big4Key, number>> = {};
	if (needsLift) {
		const sets = await db
			.select({
				exerciseName: workoutSets.exerciseName,
				weight: workoutSets.weight,
				reps: workoutSets.reps,
			})
			.from(workoutSets)
			.innerJoin(
				workoutSessions,
				eq(workoutSets.sessionId, workoutSessions.id),
			)
			.where(eq(workoutSessions.userId, user.id));

		for (const s of sets) {
			const key = resolveBig4Key(s.exerciseName);
			if (!key) continue;
			const e1rm = Number(s.weight) * (1 + s.reps / 30);
			if (e1rm > (bestByLift[key] ?? 0)) bestByLift[key] = e1rm;
		}
	}

	// Latest measurement row (covers both bodyweight + measurement goals).
	let latestMeasurement: typeof bodyMeasurements.$inferSelect | null = null;
	if (needsBodyweight || needsMeasurement) {
		const [latest] = await db
			.select()
			.from(bodyMeasurements)
			.where(eq(bodyMeasurements.userId, user.id))
			.orderBy(desc(bodyMeasurements.date))
			.limit(1);
		latestMeasurement = latest ?? null;
	}

	return rows.map((row) => {
		const goal = toGoal(row);

		let currentValue: number | null = null;
		if (goal.targetType === "lift" && goal.metricKey) {
			currentValue = bestByLift[goal.metricKey as Big4Key] ?? null;
		} else if (goal.targetType === "bodyweight") {
			currentValue = latestMeasurement?.weightKg
				? Number(latestMeasurement.weightKg)
				: null;
		} else if (
			goal.targetType === "measurement" &&
			goal.metricKey &&
			latestMeasurement
		) {
			const field = MEASUREMENT_FIELD[goal.metricKey as MeasurementKey];
			const raw = latestMeasurement[field];
			currentValue = raw != null ? Number(raw) : null;
		}

		const isComplete =
			goal.completedAt != null ||
			(currentValue != null &&
				(goal.direction === "increase"
					? currentValue >= goal.targetValue
					: currentValue <= goal.targetValue));

		return {
			...goal,
			currentValue,
			progressPercent:
				currentValue != null
					? progressPercent(
							goal.startingValue,
							currentValue,
							goal.targetValue,
						)
					: 0,
			isComplete,
			pacePerWeek: null,
			etaWeeks: null,
		};
	});
}

export async function createGoal(data: {
	title: string;
	targetType: GoalTargetType;
	metricKey?: GoalMetricKey | null;
	startingValue: number;
	targetValue: number;
	direction?: GoalDirection;
	targetDate?: string | null;
}) {
	const user = await requireAuth();
	if (!user) return { success: false, error: "Unauthorized" };

	const title = data.title.trim();
	if (!title) return { success: false, error: "Title is required" };
	if (data.targetType === "lift" && !data.metricKey) {
		return { success: false, error: "Pick a lift for a lift goal" };
	}
	if (data.targetType === "measurement" && !data.metricKey) {
		return {
			success: false,
			error: "Pick a measurement for a measurement goal",
		};
	}
	if (data.targetValue === data.startingValue) {
		return {
			success: false,
			error: "Target must differ from starting value",
		};
	}

	const [row] = await db
		.insert(userGoals)
		.values({
			userId: user.id,
			title,
			targetType: data.targetType,
			metricKey: data.metricKey ?? null,
			startingValue: data.startingValue,
			targetValue: data.targetValue,
			direction:
				data.direction ??
				(data.targetValue >= data.startingValue
					? "increase"
					: "decrease"),
			targetDate: data.targetDate ? new Date(data.targetDate) : null,
		})
		.returning();

	revalidatePath("/progress");
	return { success: true, goal: toGoal(row) };
}

export async function updateGoal(
	goalId: string,
	data: {
		title?: string;
		targetValue?: number;
		targetDate?: string | null;
		completed?: boolean;
	},
) {
	const user = await requireAuth();
	if (!user) return { success: false, error: "Unauthorized" };

	await db
		.update(userGoals)
		.set({
			...(data.title != null && { title: data.title.trim() }),
			...(data.targetValue != null && { targetValue: data.targetValue }),
			...(data.targetDate !== undefined && {
				targetDate: data.targetDate ? new Date(data.targetDate) : null,
			}),
			...(data.completed !== undefined && {
				completedAt: data.completed ? new Date() : null,
			}),
		})
		.where(and(eq(userGoals.id, goalId), eq(userGoals.userId, user.id)));

	revalidatePath("/progress");
	return { success: true };
}

export async function deleteGoal(goalId: string) {
	const user = await requireAuth();
	if (!user) return { success: false, error: "Unauthorized" };

	await db
		.delete(userGoals)
		.where(and(eq(userGoals.id, goalId), eq(userGoals.userId, user.id)));

	revalidatePath("/progress");
	return { success: true };
}
