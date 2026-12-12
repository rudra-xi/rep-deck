"use server";

import { isRedirectError } from "next/dist/client/components/redirect-error";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

export async function signInWithGoogle(redirectTo?: string) {
	try {
		const supabase = await createClient();

		const headersList = await headers();
		const host = headersList.get("host");
		const protocol = headersList.get("x-forwarded-proto") || "http";

		const origin =
			headersList.get("origin") ||
			(host
				? `${protocol}://${host}`
				: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000");

		const callbackUrl = new URL("/auth/callback", origin);
		if (redirectTo) {
			callbackUrl.searchParams.set("next", redirectTo);
		}

		const { data, error } = await supabase.auth.signInWithOAuth({
			provider: "google",
			options: {
				redirectTo: callbackUrl.toString(),
				queryParams: {
					access_type: "offline",
					prompt: "consent",
				},
			},
		});

		if (error) {
			console.error("Google sign-in error:", error);
			return { error: error.message };
		}

		if (data?.url) {
			redirect(data.url);
		}

		return { error: "No redirect URL received" };
	} catch (error) {
		if (isRedirectError(error)) throw error;
		console.error("Sign in error:", error);
		return { error: "Failed to sign in with Google" };
	}
}
