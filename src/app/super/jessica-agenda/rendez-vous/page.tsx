import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function JessicaAppointmentsRedirect() {
  redirect("/super/agenda/rendez-vous");
}
