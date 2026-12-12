"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { toCapitalized } from "@/lib/to-capitalized";
import { createClient } from "@/utils/supabase/server";

export async function generateDefaultAvatarSeed(identifier: string) {
	return `thumb-${identifier.slice(0, 8)}`;
}

export async function syncUserWithDatabase() {
	try {
		const supabase = await createClient();
		if (!supabase || !supabase.auth) return null;

		const {
			data: { user },
		} = await supabase.auth.getUser();
		if (!user) return null;
		if (!user.email) return null;

		const [existingUser] = await db
			.select()
			.from(users)
			.where(eq(users.id, user.id));

		const rawName =
			user.user_metadata?.full_name || user.email.split("@")[0] || "User";

		if (existingUser) {
			const updates: Record<string, unknown> = {};

			if (!existingUser.name) {
				updates.name = toCapitalized(rawName);
			}

			if (!existingUser.avatarSeed) {
				updates.avatarSeed = generateDefaultAvatarSeed(user.id);
			}

			if (Object.keys(updates).length === 0) {
				return existingUser;
			}

			const [updatedUser] = await db
				.update(users)
				.set(updates)
				.where(eq(users.id, existingUser.id))
				.returning();

			return updatedUser || existingUser;
		}

		const [newUser] = await db
			.insert(users)
			.values({
				id: user.id,
				email: user.email,
				name: toCapitalized(rawName),
				avatarSeed: generateDefaultAvatarSeed(user.id),
			})
			.returning();

		return newUser;
	} catch (error) {
		console.error("Sync user error:", error);
		return null;
	}
}
