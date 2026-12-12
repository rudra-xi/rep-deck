"use server";

import { and, asc, desc, eq } from "drizzle-orm";
import { getCurrentUser } from "@/actions/auth";
import { db } from "@/db";
import {
	exerciseTemplates,
	programDayTemplates,
	programTemplates,
	workoutSessions,
	workoutSets,
} from "@/db/schema";
import { toCapitalized } from "@/lib/to-capitalized";

export async function getActiveWorkoutPlan() {
	try {
		const { dbUser } = await getCurrentUser();
		if (!dbUser) return null;

		const [activeProgram] = await db
			.select()
			.from(programTemplates)
			.where(
				and(
					eq(programTemplates.userId, dbUser.id),
					eq(programTemplates.active, true),
				),
			)
			.limit(1);

		if (!activeProgram) return null;

		const days = await db
			.select()
			.from(programDayTemplates)
			.where(eq(programDayTemplates.programId, activeProgram.id))
			.orderBy(asc(programDayTemplates.dayIndex));

		const daysWithExercises = await Promise.all(
			days.map(async (day) => {
				const exercises = await db
					.select()
					.from(exerciseTemplates)
					.where(eq(exerciseTemplates.programDayId, day.id))
					.orderBy(asc(exerciseTemplates.order));

				return {
					...day,
					label: toCapitalized(day.label),
					exercises: exercises.map((e) => ({
						...e,
						name: toCapitalized(e.name),
					})),
				};
			}),
		);

		return {
			...activeProgram,
			name: toCapitalized(activeProgram.name),
			days: daysWithExercises,
		};
	} catch (error) {
		console.error("Error fetching active workout plan:", error);
		return null;
	}
}

export async function getWorkoutSessionDetails(sessionId: string) {
	try {
		const { dbUser } = await getCurrentUser();
		if (!dbUser) return null;

		const allSessions = await db
			.select({
				id: workoutSessions.id,
				date: workoutSessions.date,
			})
			.from(workoutSessions)
			.where(eq(workoutSessions.userId, dbUser.id))
			.orderBy(desc(workoutSessions.date));

		const sessionList = allSessions.map((s) => ({
			id: s.id,
			date: s.date.toISOString(),
		}));

		const [session] = await db
			.select()
			.from(workoutSessions)
			.where(
				and(
					eq(workoutSessions.id, sessionId),
					eq(workoutSessions.userId, dbUser.id),
				),
			)
			.limit(1);

		if (!session) return null;

		let programName = "Workout Session";
		if (session.programId) {
			const [program] = await db
				.select({ name: programTemplates.name })
				.from(programTemplates)
				.where(eq(programTemplates.id, session.programId))
				.limit(1);
			if (program) programName = toCapitalized(program.name);
		}

		const sets = await db
			.select()
			.from(workoutSets)
			.where(eq(workoutSets.sessionId, sessionId))
			.orderBy(asc(workoutSets.setNumber));

		return {
			id: session.id,
			rawDate: session.date.toISOString(),
			date: new Date(session.date).toLocaleDateString("en-US", {
				weekday: "short",
				day: "numeric",
				month: "short",
				year: "numeric",
			}),
			programName,
			sets: sets.map((set) => ({
				id: set.id,
				exercise: toCapitalized(set.exerciseName),
				weightKg: Number(set.weight),
				reps: set.reps,
				rpe: set.rpe ? Number(set.rpe) : undefined,
				notes: set.notes,
				isPR: set.isPR || false,
			})),
			sessions: sessionList,
		};
	} catch (error) {
		console.error("Error fetching workout details:", error);
		return null;
	}
}
