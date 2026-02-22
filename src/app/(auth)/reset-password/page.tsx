import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import ResetPasswordForm from "./ResetPasswordForm";

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
