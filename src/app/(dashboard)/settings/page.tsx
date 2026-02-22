import type { Metadata } from "next";
import { auth } from "@/lib/auth/auth";

export const dynamic = "force-dynamic";
import { PageHeader } from "@/components/app/shared/PageHeader";
import { SettingsTabs } from "@/components/app/settings/SettingsTabs";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await auth();

  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader
        title="Settings"
        description="Manage your profile and preferences"
      />
      <SettingsTabs session={session} />
    </div>
  );
}
