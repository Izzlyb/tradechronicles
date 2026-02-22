import type { Metadata } from "next";
import { db } from "@/db";

export const dynamic = "force-dynamic";
import { users } from "@/db/schema/users";
import { PageHeader } from "@/components/app/shared/PageHeader";
import { UsersTable } from "@/components/app/admin/UsersTable";

export const metadata: Metadata = { title: "Admin — Users" };

export default async function AdminPage() {
  const allUsers = await db.select().from(users);

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        description="Manage users and roles"
      />
      <UsersTable data={allUsers} />
    </div>
  );
}
