"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/actions/auth";

export async function requireAuth() {
	const { supabaseUser } = await getCurrentUser();
	if (!supabaseUser) return null;
	return supabaseUser;
}

export async function purgePlansCache() {
	revalidatePath("/plans", "page");
	revalidatePath("/plans/[id]", "page");
}
