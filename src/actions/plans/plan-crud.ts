"use server";

import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
	exerciseTemplates,
	programDayTemplates,
	programTemplates,
} from "@/db/schema";
import { toCapitalized } from "@/lib/to-capitalized";
import { isValidWeekday } from "@/lib/weekday-anchor";
import { purgePlansCache, requireAuth } from "./cache";

export async function getUserPlans() {
	const user = await requireAuth();
	if (!user) return [];

	const plans = await db
		.select()
		.from(programTemplates)
		.where(eq(programTemplates.userId, user.id))
		.orderBy(asc(programTemplates.startDate));

	return Promise.all(
		plans.map(async (plan) => {
			const days = await db
				.select()
				.from(programDayTemplates)
				.where(eq(programDayTemplates.programId, plan.id))
				.orderBy(asc(programDayTemplates.dayIndex));

			const daysWithExercises = await Promise.all(
				days.map(async (day) => {
					const exercises = await db
						.select()
						.from(exerciseTemplates)
						.where(eq(exerciseTemplates.programDayId, day.id))
						.orderBy(asc(exerciseTemplates.order));

					return { ...day, exercises };
				}),
			);

			return { ...plan, days: daysWithExercises };
		}),
	);
}

export async function createPlan(data: {
	name: string;
	version?: number;
	startDate?: string | null;
	anchorWeekday?: number | null;
}) {
	const user = await requireAuth();
	if (!user) return { success: false, error: "Unauthorized" };

	const [newPlan] = await db
		.insert(programTemplates)
		.values({
			userId: user.id,
			name: toCapitalized(data.name),
			version: data.version ?? 1,
			startDate: data.startDate ? new Date(data.startDate) : null,
			anchorWeekday:
				data.anchorWeekday != null && isValidWeekday(data.anchorWeekday)
					? data.anchorWeekday
					: null,
			active: false,
		})
		.returning();

	purgePlansCache();
	return { success: true, plan: newPlan };
}

export async function updatePlan(
	planId: string,
	data: {
		name?: string;
		version?: number;
		startDate?: string | null;
		anchorWeekday?: number | null;
	},
) {
	const user = await requireAuth();
	if (!user) return { success: false, error: "Unauthorized" };

	await db
		.update(programTemplates)
		.set({
			...(data.name && { name: toCapitalized(data.name) }),
			...(data.version !== undefined && { version: data.version }),
			...(data.startDate !== undefined && {
				startDate: data.startDate ? new Date(data.startDate) : null,
			}),
			...(data.anchorWeekday !== undefined && {
				anchorWeekday:
					data.anchorWeekday != null &&
					isValidWeekday(data.anchorWeekday)
						? data.anchorWeekday
						: null,
			}),
		})
		.where(
			and(
				eq(programTemplates.id, planId),
				eq(programTemplates.userId, user.id),
			),
		);

	purgePlansCache();
	return { success: true };
}

export async function setActivePlan(planId: string) {
	const user = await requireAuth();
	if (!user) return { success: false, error: "Unauthorized" };

	await db
		.update(programTemplates)
		.set({ active: false })
		.where(eq(programTemplates.userId, user.id));

	await db
		.update(programTemplates)
		.set({ active: true })
		.where(
			and(
				eq(programTemplates.id, planId),
				eq(programTemplates.userId, user.id),
			),
		);

	purgePlansCache();
	return { success: true };
}

export async function deletePlan(planId: string) {
	const user = await requireAuth();
	if (!user) return { success: false, error: "Unauthorized" };

	await db
		.delete(programTemplates)
		.where(
			and(
				eq(programTemplates.id, planId),
				eq(programTemplates.userId, user.id),
			),
		);

	purgePlansCache();
	return { success: true };
}

export async function duplicatePlan(
	planId: string,
	options?: { name?: string; version?: number },
) {
	try {
		const user = await requireAuth();
		if (!user) return { success: false, error: "Unauthorized" };

		if (!planId) {
			return { success: false, error: "Plan ID is required" };
		}

		const [originalPlan] = await db
			.select()
			.from(programTemplates)
			.where(
				and(
					eq(programTemplates.id, planId),
					eq(programTemplates.userId, user.id),
				),
			)
			.limit(1);

		if (!originalPlan) {
			return { success: false, error: "Plan not found" };
		}

		const [newPlan] = await db
			.insert(programTemplates)
			.values({
				userId: user.id,
				name: options?.name?.trim()
					? toCapitalized(options.name.trim())
					: `${toCapitalized(originalPlan.name)} (Copy)`,
				version: options?.version ?? originalPlan.version + 1,
				startDate: null,
				active: false,
			})
			.returning();

		const days = await db
			.select()
			.from(programDayTemplates)
			.where(eq(programDayTemplates.programId, planId))
			.orderBy(asc(programDayTemplates.dayIndex));

		for (const day of days) {
			const [newDay] = await db
				.insert(programDayTemplates)
				.values({
					programId: newPlan.id,
					label: toCapitalized(day.label),
					dayIndex: day.dayIndex,
					isRestDay: day.isRestDay,
				})
				.returning();

			const exercises = await db
				.select()
				.from(exerciseTemplates)
				.where(eq(exerciseTemplates.programDayId, day.id))
				.orderBy(asc(exerciseTemplates.order));

			if (exercises.length > 0) {
				await db.insert(exerciseTemplates).values(
					exercises.map((e) => ({
						programDayId: newDay.id,
						name: toCapitalized(e.name),
						type: e.type,
						targetSets: e.targetSets,
						targetRepRange: e.targetRepRange,
						order: e.order,
					})),
				);
			}
		}

		purgePlansCache();
		return { success: true, plan: newPlan };
	} catch (error) {
		console.error("Error in duplicatePlan:", error);
		return {
			success: false,
			error:
				error instanceof Error
					? error.message
					: "Failed to duplicate plan",
		};
	}
}
