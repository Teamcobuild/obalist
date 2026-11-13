import type { Metadata } from "next";
import { ActiveTripScreen } from "@/features/trips/components/ActiveTripScreen";

export const metadata: Metadata = { title: "Active Trip" };

export default function ActiveTripPage() {
  return <ActiveTripScreen />;
}
