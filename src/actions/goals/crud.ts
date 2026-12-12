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
	GoalTargetType,
	GoalWithProgress,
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
		liftKey: (row.liftKey as Big4Key | null) ?? null,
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

export async function getGoals(): Promise<GoalWithProgress[]> {
	const user = await requireAuth();
	if (!user) return [];

	const rows = await db
		.select()
		.from(userGoals)
		.where(eq(userGoals.userId, user.id))
		.orderBy(desc(userGoals.createdAt));

	if (rows.length === 0) return [];

	// Current best e1RM per Big4 lift — same math as getStrengthOverview.
	const bestByLift: Partial<Record<Big4Key, number>> = {};
	const hasLiftGoal = rows.some((r) => r.targetType === "lift");

	if (hasLiftGoal) {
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

	// Latest bodyweight measurement.
	let latestWeight: number | null = null;
	if (rows.some((r) => r.targetType === "bodyweight")) {
		const [latest] = await db
			.select({ weightKg: bodyMeasurements.weightKg })
			.from(bodyMeasurements)
			.where(eq(bodyMeasurements.userId, user.id))
			.orderBy(desc(bodyMeasurements.date))
			.limit(1);
		latestWeight = latest?.weightKg ? Number(latest.weightKg) : null;
	}

	return rows.map((row) => {
		const goal = toGoal(row);
		const currentValue =
			goal.targetType === "lift" && goal.liftKey
				? (bestByLift[goal.liftKey] ?? null)
				: latestWeight;

		const isComplete =
			goal.completedAt != null ||
			(currentValue != null &&
				(goal.direction === "increase"
					? currentValue >= goal.targetValue
					: currentValue <= goal.targetValue));

		// Pace + ETA are computed client-side from the same chart data
		// the page already has; server returns null so the card can
		// decide whether to render them.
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
	liftKey?: Big4Key | null;
	startingValue: number;
	targetValue: number;
	direction?: GoalDirection;
	targetDate?: string | null;
}) {
	const user = await requireAuth();
	if (!user) return { success: false, error: "Unauthorized" };

	const title = data.title.trim();
	if (!title) return { success: false, error: "Title is required" };
	if (data.targetType === "lift" && !data.liftKey) {
		return { success: false, error: "Pick a lift for a lift goal" };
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
			liftKey: data.liftKey ?? null,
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
