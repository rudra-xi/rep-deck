import { useMounted } from "./account-hook/use-mounted";
import { usePreferences } from "./account-hook/use-preferences";
import { useProfileForm } from "./account-hook/use-profile-form";
import {
	THEME_OPTIONS,
	type ThemeSlug,
	useThemeSelection,
} from "./account-hook/use-theme-selection";

import { useChallenge } from "./dashboard-hook/use-challenge";
import { useDashboardData } from "./dashboard-hook/use-dashboard-data";
import { useKpiCards } from "./dashboard-hook/use-kpi-cards";
import { useLastWorkout } from "./dashboard-hook/use-last-workout";
import { useStrengthChart } from "./dashboard-hook/use-strength-chart";

import { useDataQuality } from "./metrics-hook/use-data-quality";
import { useMeasurementReminders } from "./metrics-hook/use-measurement-reminders";
import { useMuscleSizeTrend } from "./metrics-hook/use-muscle-size-trend";
import { useQuickAddMeasurement } from "./metrics-hook/use-quick-add-measurement";
import { useQuickStats } from "./metrics-hook/use-quick-stats";

import { useDialog } from "./plans-hook/use-dialog";
import { useDialogForm } from "./plans-hook/use-dialog-form";
import { useFormField } from "./plans-hook/use-form-field";
import { useMediaQuery } from "./plans-hook/use-media-query";

import { useAllMeasurements } from "./progress-hook/use-all-measurements";
import { useBodyMetrics } from "./progress-hook/use-body-metrics";
import { useGoals } from "./progress-hook/use-goals";
import { useLiftDetails } from "./progress-hook/use-lift-details";
import { useSessionHistory } from "./progress-hook/use-session-history";
import { useStrengthOverview } from "./progress-hook/use-strength-overview";
import { useTrainingFrequency } from "./progress-hook/use-training-frequency";
import { useHideOnScroll } from "./use-hide-on-scroll";
import { useToastPosition } from "./use-toast-position";
import { useExerciseInputs } from "./workout-log-hook/use-exercise-inputs";
import { useExercisePerformance } from "./workout-log-hook/use-exercise-performance";
import { useRangedInput } from "./workout-log-hook/use-ranged-input";
import { useWorkoutDraft } from "./workout-log-hook/use-workout-draft";
import { useWorkoutSession } from "./workout-log-hook/use-workout-session";

export {
	useToastPosition,
	useDialog,
	useDialogForm,
	useFormField,
	useRangedInput,
	useWorkoutDraft,
	useHideOnScroll,
	useExerciseInputs,
	useExercisePerformance,
	useWorkoutSession,
	useMediaQuery,
	useGoals,
	useChallenge,
	useStrengthChart,
	useDashboardData,
	useKpiCards,
	useLastWorkout,
	useBodyMetrics,
	useLiftDetails,
	useSessionHistory,
	useStrengthOverview,
	useAllMeasurements,
	useTrainingFrequency,
	useDataQuality,
	useMeasurementReminders,
	useMuscleSizeTrend,
	useQuickAddMeasurement,
	useQuickStats,
	useThemeSelection,
	THEME_OPTIONS,
	type ThemeSlug,
	usePreferences,
	useMounted,
	useProfileForm,
};
