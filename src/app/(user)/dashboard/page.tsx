import {
	getDashboardData,
	getWeeklyConsistency,
	getWeeklyVolume,
} from "@/actions/dashboard";
import { getPlanDayBreakdown } from "@/actions/progress";
import { getActiveWorkoutPlan } from "@/actions/workout";
import { DashboardClientPage } from "./client-page";

export default async function DashboardPage() {
	const [
		dashboardData,
		breakdownData,
		activePlan,
		consistencyData,
		volumeData,
	] = await Promise.all([
		getDashboardData(),
		getPlanDayBreakdown(2),
		getActiveWorkoutPlan(),
		getWeeklyConsistency(4),
		getWeeklyVolume(8),
	]);

	return (
		<DashboardClientPage
			initialData={dashboardData}
			breakdownData={breakdownData}
			anchorWeekday={activePlan?.anchorWeekday ?? null}
			programName={activePlan?.name}
			consistencyData={consistencyData}
			volumeData={volumeData}
		/>
	);
}
