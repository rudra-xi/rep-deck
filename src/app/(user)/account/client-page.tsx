"use client";

import {
	AboutSection,
	FeedbackSection,
	PreferencesSection,
	ProfileSection,
	ThemeSection,
} from "@/account";
import { PageTitleCard, } from "@/common";

import type { UserPreferences, UserProfile } from "@/types";

interface AccountClientPageProps {
	initialProfile: UserProfile;
	initialPreferences: UserPreferences;
}

export function AccountClientPage({
	initialProfile,
	initialPreferences,
}: AccountClientPageProps) {
	return (
		<section className="lg:space-y-6 space-y-8">
			<PageTitleCard
				title="Account"
				subTitle="Profile, units, theme, and support"
			/>

			<div className="space-y-3 w-full">
				<ProfileSection profile={initialProfile} />
			</div>

			<div className="space-y-3 w-full">
				<div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start w-full">
					<PreferencesSection
						initialPreferences={initialPreferences}
					/>
					<ThemeSection />
				</div>
			</div>

			<div className="space-y-3 w-full">
				<div className="space-y-6 w-full">
					<FeedbackSection />
					<AboutSection />
				</div>
			</div>
		</section>
	);
}
