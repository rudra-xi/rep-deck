"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getUserPreferences } from "@/actions/account";
import { getCurrentUser } from "@/actions/auth";
import { db } from "@/db";
import { bodyMeasurements } from "@/db/schema";
import {
	parseMeasurementToIn,
	parseWeightToKg,
} from "@/lib/units";
import type { MeasurementFormData } from "@/types/metrics";

export async function createMeasurement(formData: MeasurementFormData) {
	try {
		const { dbUser } = await getCurrentUser();
		if (!dbUser) return { success: false, error: "Unauthorized" };

		const prefs = await getUserPreferences();

		const weightKg = formData.weightKg
			? parseWeightToKg(formData.weightKg, prefs.weightUnit)
			: null;

		const armsIn = formData.armsIn
			? parseMeasurementToIn(formData.armsIn, prefs.measurementUnit)
			: null;
		const forearmsIn = formData.forearmsIn
			? parseMeasurementToIn(formData.forearmsIn, prefs.measurementUnit)
			: null;
		const thighsIn = formData.thighsIn
			? parseMeasurementToIn(formData.thighsIn, prefs.measurementUnit)
			: null;
		const chestIn = formData.chestIn
			? parseMeasurementToIn(formData.chestIn, prefs.measurementUnit)
			: null;
		const waistIn = formData.waistIn
			? parseMeasurementToIn(formData.waistIn, prefs.measurementUnit)
			: null;
		const hipsIn = formData.hipsIn
			? parseMeasurementToIn(formData.hipsIn, prefs.measurementUnit)
			: null;

		await db.insert(bodyMeasurements).values({
			userId: dbUser.id,
			date: formData.date,
			weightKg,
			bodyFatPercent: formData.bodyFatPercent ?? null,
			armsIn,
			forearmsIn,
			thighsIn,
			chestIn,
			waistIn,
			hipsIn,
			notes: formData.notes ?? null,
		});

		revalidatePath("/metrics");
		revalidatePath("/dashboard");
		return { success: true };
	} catch (error) {
		console.error("Error creating measurement:", error);
		return { success: false, error: "Failed to save measurement" };
	}
}

export async function deleteMeasurement(measurementId: string) {
	try {
		const { dbUser } = await getCurrentUser();
		if (!dbUser) return { success: false, error: "Unauthorized" };

		await db
			.delete(bodyMeasurements)
			.where(
				and(
					eq(bodyMeasurements.id, measurementId),
					eq(bodyMeasurements.userId, dbUser.id),
				),
			);

		revalidatePath("/metrics");
		revalidatePath("/dashboard");
		return { success: true };
	} catch (error) {
		console.error("Error deleting measurement:", error);
		return { success: false, error: "Failed to delete measurement" };
	}
}

export async function updateMeasurement(
	measurementId: string,
	formData: Partial<MeasurementFormData>,
) {
	try {
		const { dbUser } = await getCurrentUser();
		if (!dbUser) return { success: false, error: "Unauthorized" };

		const prefs = await getUserPreferences();

		const updates: Record<string, unknown> = {};

		if (formData.date) updates.date = formData.date;

		if (formData.weightKg !== undefined) {
			updates.weightKg = formData.weightKg
				? parseWeightToKg(formData.weightKg, prefs.weightUnit)
				: null;
		}

		if (formData.bodyFatPercent !== undefined) {
			updates.bodyFatPercent = formData.bodyFatPercent ?? null;
		}

		const measurementFields = [
			"armsIn",
			"forearmsIn",
			"thighsIn",
			"chestIn",
			"waistIn",
			"hipsIn",
		] as const;

		for (const field of measurementFields) {
			if (formData[field] !== undefined) {
				updates[field] = formData[field]
					? parseMeasurementToIn(
							formData[field] as number,
							prefs.measurementUnit,
						)
					: null;
			}
		}

		if (formData.notes !== undefined)
			updates.notes = formData.notes ?? null;

		await db
			.update(bodyMeasurements)
			.set(updates)
			.where(
				and(
					eq(bodyMeasurements.id, measurementId),
					eq(bodyMeasurements.userId, dbUser.id),
				),
			);

		revalidatePath("/metrics");
		revalidatePath("/dashboard");
		return { success: true };
	} catch (error) {
		console.error("Error updating measurement:", error);
		return { success: false, error: "Failed to update measurement" };
	}
}

export async function getMeasurementById(measurementId: string) {
	try {
		const { dbUser } = await getCurrentUser();
		if (!dbUser) return null;

		const [measurement] = await db
			.select()
			.from(bodyMeasurements)
			.where(
				and(
					eq(bodyMeasurements.id, measurementId),
					eq(bodyMeasurements.userId, dbUser.id),
				),
			)
			.limit(1);

		return measurement ?? null;
	} catch (error) {
		console.error("Error fetching measurement:", error);
		return null;
	}
}
