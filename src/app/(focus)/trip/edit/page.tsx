import type { Metadata } from "next";
import { EditTripScreen } from "@/features/trips/components/PlanTripScreens";

export const metadata: Metadata = { title: "Edit Trip" };

export default function EditTripPage() {
  return <EditTripScreen />;
}
