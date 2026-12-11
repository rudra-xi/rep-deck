import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { createGoal, deleteGoal, getGoals, updateGoal } from "@/actions/goals";
import type { GoalWithProgress } from "@/types/goals";

export function useGoals(initialData: GoalWithProgress[] = []) {
	const [goals, setGoals] = useState<GoalWithProgress[]>(initialData);
	const [loading, setLoading] = useState(initialData.length === 0);

	const refresh = useCallback(async () => {
		setLoading(true);
		try {
			const res = await getGoals();
			setGoals(res);
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		if (initialData.length === 0) refresh();
	}, [initialData.length, refresh]);

	const addGoal = useCallback(
		async (data: Parameters<typeof createGoal>[0]) => {
			const res = await createGoal(data);
			if (!res.success) {
				toast.error(res.error ?? "Failed to create goal");
				return false;
			}
			await refresh();
			toast.success("Goal created");
			return true;
		},
		[refresh],
	);

	const editGoal = useCallback(
		async (id: string, data: Parameters<typeof updateGoal>[1]) => {
			const res = await updateGoal(id, data);
			if (!res.success) {
				toast.error(res.error ?? "Failed to update goal");
				return false;
			}
			await refresh();
			return true;
		},
		[refresh],
	);

	const removeGoal = useCallback(
		async (id: string) => {
			const res = await deleteGoal(id);
			if (!res.success) {
				toast.error(res.error ?? "Failed to delete goal");
				return false;
			}
			await refresh();
			toast.success("Goal deleted");
			return true;
		},
		[refresh],
	);

	return {
		goals,
		activeGoals: goals.filter((g) => !g.completedAt),
		completedGoals: goals.filter((g) => g.completedAt != null),
		loading,
		addGoal,
		editGoal,
		removeGoal,
		refresh,
	};
}
