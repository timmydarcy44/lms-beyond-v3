import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function JessicaAppointmentDetailRedirect({
  params,
}: {
  params: Promise<{ learnerId: string }>;
}) {
  const { learnerId } = await params;
  redirect(`/super/agenda/rendez-vous/${learnerId}`);
}
