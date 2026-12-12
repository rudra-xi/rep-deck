"server-only";
"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { users } from "@/db/schema";
import type { UserPreferences } from "@/types";
import { getCurrentUser } from "../auth";

export async function getUserPreferences(): Promise<UserPreferences> {
	const { dbUser } = await getCurrentUser();
	if (!dbUser) return { weightUnit: "kg", measurementUnit: "in" };

	return {
		weightUnit: (dbUser.weightUnit as "kg" | "lb") || "kg",
		measurementUnit: (dbUser.measurementUnit as "cm" | "in") || "in",
	};
}

export async function updatePreferences(preferences: UserPreferences) {
	try {
		const { dbUser } = await getCurrentUser();
		if (!dbUser) return { success: false, error: "Unauthorized" };

		await db
			.update(users)
			.set({
				weightUnit: preferences.weightUnit,
				measurementUnit: preferences.measurementUnit,
			})
			.where(eq(users.id, dbUser.id));

		revalidatePath("/account");
		revalidatePath("/metrics");
		revalidatePath("/dashboard");
		return { success: true };
	} catch (err) {
		return {
			success: false,
			error:
				err instanceof Error
					? err.message
					: "Failed to save preferences",
		};
	}
}
