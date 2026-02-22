import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import LoginForm from "./LoginForm";

export default function LoginPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
      <LoginForm />
    </Suspense>
  );
}
