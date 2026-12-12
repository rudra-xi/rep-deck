"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createClient } from "@/utils/supabase/server";
import { syncUserWithDatabase } from "./sync-user";

function generateDefaultAvatarSeed(identifier: string) {
	return `thumb-${identifier.slice(0, 8)}`;
}

export async function getCurrentUser() {
	try {
		const supabase = await createClient();

		if (!supabase || !supabase.auth) {
			return { supabaseUser: null, dbUser: null };
		}

		const {
			data: { user },
			error,
		} = await supabase.auth.getUser();

		if (error || !user) {
			return { supabaseUser: null, dbUser: null };
		}

		const [dbUser] = await db
			.select()
			.from(users)
			.where(eq(users.id, user.id));

		if (!dbUser) {
			const syncedUser = await syncUserWithDatabase();
			if (!syncedUser) return { supabaseUser: null, dbUser: null };
			return { supabaseUser: user, dbUser: syncedUser };
		}

		if (!dbUser.avatarSeed) {
			const [updatedUser] = await db
				.update(users)
				.set({
					avatarSeed: generateDefaultAvatarSeed(user.id),
				})
				.where(eq(users.id, dbUser.id))
				.returning();

			return { supabaseUser: user, dbUser: updatedUser || dbUser };
		}

		return { supabaseUser: user, dbUser };
	} catch (error) {
		console.error("Get current user error:", error);
		return { supabaseUser: null, dbUser: null };
	}
}
