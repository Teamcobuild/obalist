import type { Metadata } from "next";
import { NewTripScreen } from "@/features/trips/components/PlanTripScreens";

export const metadata: Metadata = { title: "Plan a New Trip" };

export default function NewTripPage() {
  return <NewTripScreen />;
}
