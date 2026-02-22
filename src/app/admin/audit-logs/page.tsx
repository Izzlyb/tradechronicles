import type { Metadata } from "next";
import { db } from "@/db";

export const dynamic = "force-dynamic";
import { auditLogs } from "@/db/schema/auditLogs";
import { desc } from "drizzle-orm";
import { PageHeader } from "@/components/app/shared/PageHeader";
import { AuditLogsTable } from "@/components/app/admin/AuditLogsTable";

export const metadata: Metadata = { title: "Admin — Audit Logs" };

export default async function AuditLogsPage() {
  const logs = await db
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(500);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Logs"
        description="Track all system changes"
      />
      <AuditLogsTable data={logs} />
    </div>
  );
}
