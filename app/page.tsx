import { redirect } from "next/navigation";

/**
 * Root page — immediately redirects to the dashboard.
 * All application functionality lives under /dashboard.
 */
export default function RootPage() {
  redirect("/dashboard");
}
