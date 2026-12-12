"use server";

import { revalidatePath } from "next/cache";
import { getUserPreferences } from "@/actions/account";
import { getCurrentUser } from "@/actions/auth";
import { db } from "@/db";
import {
	exerciseTemplates,
	workoutSessions,
	workoutSets,
} from "@/db/schema";
import { toCapitalized } from "@/lib/to-capitalized";
import { parseWeightToKg } from "@/lib/units";
import { checkIfPR } from "./check-pr";

export async function finishWorkoutSession(data: {
	programId?: string;
	dayIndex?: number;
	notes?: string;
	date?: string;
	sets: Array<{
		exerciseName: string;
		templateId?: string;
		setNumber: number;
		weight: number;
		reps: number;
		rpe?: number;
		notes?: string;
	}>;
}) {
	try {
		const { dbUser } = await getCurrentUser();
		if (!dbUser) {
			return { success: false, error: "Unauthorized" };
		}

		const prefs = await getUserPreferences();

		const missingTemplateNames = [
			...new Set(
				data.sets
					.filter((s) => !s.templateId)
					.map((s) =>
						toCapitalized(s.exerciseName).trim().toLowerCase(),
					),
			),
		];

		const templateMap = new Map<string, string>();

		if (missingTemplateNames.length > 0) {
			const matchedTemplates = await db
				.select({
					id: exerciseTemplates.id,
					name: exerciseTemplates.name,
				})
				.from(exerciseTemplates);

			matchedTemplates.forEach((t) => {
				templateMap.set(t.name.trim().toLowerCase(), t.id);
			});
		}

		const exerciseNoteMap = new Map<string, string>();
		data.sets.forEach((set) => {
			const normalizedKey = toCapitalized(set.exerciseName)
				.trim()
				.toLowerCase();
			if (set.notes && set.notes.trim() !== "") {
				exerciseNoteMap.set(normalizedKey, set.notes.trim());
			}
		});

		const sessionDate = data.date ? new Date(data.date) : new Date();

		let prCount = 0;

		const result = await db.transaction(async (tx) => {
			const [session] = await tx
				.insert(workoutSessions)
				.values({
					userId: dbUser.id,
					programId: data.programId || null,
					dayIndex: data.dayIndex || null,
					notes: data.notes?.trim() || null,
					date: sessionDate,
				})
				.returning();

			if (data.sets.length > 0) {
				const setsWithPR = await Promise.all(
					data.sets.map(async (set) => {
						const capitalizedName = toCapitalized(set.exerciseName);
						const normalizedName = capitalizedName
							.trim()
							.toLowerCase();
						const resolvedTemplateId =
							set.templateId ||
							templateMap.get(normalizedName) ||
							null;

						const weightKg = parseWeightToKg(
							Number(set.weight),
							prefs.weightUnit as "kg" | "lb",
						);

						const isPR = await checkIfPR(
							dbUser.id,
							capitalizedName,
							weightKg,
							set.reps,
						);

						const finalNote =
							set.notes?.trim() ||
							exerciseNoteMap.get(normalizedName) ||
							null;

						return {
							sessionId: session.id,
							exerciseName: capitalizedName,
							templateId: resolvedTemplateId,
							setNumber: set.setNumber,
							weight: weightKg,
							reps: set.reps,
							rpe: set.rpe || null,
							notes: finalNote,
							isPR,
						};
					}),
				);

				await tx.insert(workoutSets).values(setsWithPR);

				prCount = setsWithPR.filter((s) => s.isPR).length;
			}

			return session;
		});

		revalidatePath("/workout-log");
		return { success: true, session: result, prCount };
	} catch (error) {
		console.error("Error saving workout session:", error);
		return {
			success: false,
			error:
				error instanceof Error
					? error.message
					: "Failed to save session",
		};
	}
}
