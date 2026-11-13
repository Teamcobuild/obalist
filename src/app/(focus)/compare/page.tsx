import type { Metadata } from "next";
import { CompareScreen } from "@/features/compare/CompareScreen";

export const metadata: Metadata = { title: "Compare Prices" };

export default function ComparePage() {
  return <CompareScreen />;
}
