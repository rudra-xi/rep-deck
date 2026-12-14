import { redirect } from "next/navigation";
import { getCurrentUser } from "@/actions/auth";
import { getGoals } from "@/actions/goals";
import ProgressClientPage from "./client-page";

export default async function Progress() {
	const { supabaseUser } = await getCurrentUser();
	if (!supabaseUser) redirect("/");

	const goals = await getGoals();

	return <ProgressClientPage initialGoals={goals} />;
}
