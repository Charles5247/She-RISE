import { IntakeForm } from "@/components/IntakeForm";
import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
export default async function Page() {
  const user = await getSessionUser();
  if (!user || user.role !== "participant") redirect("/login");
  return <IntakeForm kind="participant" />;
}
