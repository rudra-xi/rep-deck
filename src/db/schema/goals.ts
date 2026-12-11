import {
	index,
	numeric,
	pgTable,
	text,
	timestamp,
	uuid,
} from "drizzle-orm/pg-core";
import { users } from "./users";

export const userGoals = pgTable(
	"user_goals",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		title: text("title").notNull(),
		targetType: text("target_type").notNull(), // "lift" | "bodyweight"
		liftKey: text("lift_key"), // Big4Key | null
		startingValue: numeric("starting_value", {
			precision: 6,
			scale: 2,
			mode: "number",
		}).notNull(),
		targetValue: numeric("target_value", {
			precision: 6,
			scale: 2,
			mode: "number",
		}).notNull(),
		direction: text("direction").notNull().default("increase"), // "increase" | "decrease"
		targetDate: timestamp("target_date", { withTimezone: true }),
		completedAt: timestamp("completed_at", { withTimezone: true }),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => ({
		userIdx: index("user_goals_user_idx").on(table.userId),
	}),
);

export type UserGoal = typeof userGoals.$inferSelect;
