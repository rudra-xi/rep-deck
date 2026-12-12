"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
	exerciseTemplates,
	programDayTemplates,
	programTemplates,
} from "@/db/schema";
import { toCapitalized } from "@/lib/to-capitalized";
import { purgePlansCache, requireAuth } from "./cache";

export async function addExerciseToDay(data: {
	programDayId: string;
	name: string;
	type?: string;
	targetSets?: number;
	targetRepRange?: string;
}) {
	const user = await requireAuth();
	if (!user) return { success: false, error: "Unauthorized" };

	const currentExercises = await db
		.select()
		.from(exerciseTemplates)
		.where(eq(exerciseTemplates.programDayId, data.programDayId));

	const [newExercise] = await db
		.insert(exerciseTemplates)
		.values({
			programDayId: data.programDayId,
			name: toCapitalized(data.name),
			type: data.type || "General",
			targetSets: data.targetSets ?? 3,
			targetRepRange: data.targetRepRange || "8-12",
			order: currentExercises.length + 1,
		})
		.returning();

	purgePlansCache();
	return { success: true, exercise: newExercise };
}

export async function updateExercise(
	exerciseId: string,
	data: {
		name?: string;
		type?: string;
		targetSets?: number;
		targetRepRange?: string;
	},
) {
	const user = await requireAuth();
	if (!user) return { success: false, error: "Unauthorized" };

	await db
		.update(exerciseTemplates)
		.set({
			...(data.name && { name: toCapitalized(data.name) }),
			...(data.type && { type: data.type }),
			...(data.targetSets !== undefined && {
				targetSets: data.targetSets,
			}),
			...(data.targetRepRange && {
				targetRepRange: data.targetRepRange,
			}),
		})
		.where(eq(exerciseTemplates.id, exerciseId));

	purgePlansCache();
	return { success: true };
}

export async function deleteExercise(exerciseId: string) {
	const user = await requireAuth();
	if (!user) return { success: false, error: "Unauthorized" };

	await db
		.delete(exerciseTemplates)
		.where(eq(exerciseTemplates.id, exerciseId));

	purgePlansCache();
	return { success: true };
}

export async function reorderExercises(
	programDayId: string,
	orderedIds: string[],
): Promise<{ success: true } | { success: false; error: string }> {
	try {
		const user = await requireAuth();
		if (!user) return { success: false, error: "Unauthorized" };

		const [day] = await db
			.select({
				id: programDayTemplates.id,
				userId: programTemplates.userId,
			})
			.from(programDayTemplates)
			.innerJoin(
				programTemplates,
				eq(programDayTemplates.programId, programTemplates.id),
			)
			.where(eq(programDayTemplates.id, programDayId))
			.limit(1);

		if (!day || day.userId !== user.id) {
			return { success: false, error: "Day not found" };
		}

		const existing = await db
			.select({ id: exerciseTemplates.id })
			.from(exerciseTemplates)
			.where(eq(exerciseTemplates.programDayId, programDayId));

		const existingIds = new Set(existing.map((e) => e.id));

		if (
			orderedIds.length !== existing.length ||
			!orderedIds.every((id) => existingIds.has(id))
		) {
			return { success: false, error: "Invalid exercise order" };
		}

		await db.transaction(async (tx) => {
			for (let i = 0; i < orderedIds.length; i++) {
				await tx
					.update(exerciseTemplates)
					.set({ order: i + 1 })
					.where(eq(exerciseTemplates.id, orderedIds[i]));
			}
		});

		purgePlansCache();
		return { success: true };
	} catch (error) {
		console.error("Error reordering exercises:", error);
		return {
			success: false,
			error:
				error instanceof Error
					? error.message
					: "Failed to reorder exercises",
		};
	}
}
