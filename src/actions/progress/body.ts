"use server";

import { format } from "date-fns";
import { asc, eq } from "drizzle-orm";
import { getCurrentUser } from "@/actions/auth";
import { db } from "@/db";
import {
	bodyMeasurements,
} from "@/db/schema";

export async function getBodyMetrics() {
	try {
		const { dbUser } = await getCurrentUser();
		if (!dbUser) return [];

		const measurements = await db
			.select({
				date: bodyMeasurements.date,
				weight: bodyMeasurements.weightKg,
				bodyFat: bodyMeasurements.bodyFatPercent,
			})
			.from(bodyMeasurements)
			.where(eq(bodyMeasurements.userId, dbUser.id))
			.orderBy(asc(bodyMeasurements.date));

		return measurements.map((m) => ({
			date: format(new Date(m.date), "MMM d, yyyy"),
			weight: m.weight ? Number(m.weight) : null,
			bodyFat: m.bodyFat ? Number(m.bodyFat) : null,
		}));
	} catch (error) {
		console.error("Error fetching body metrics:", error);
		return [];
	}
}
