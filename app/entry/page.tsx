"use client";

import { ProtectedRoute } from "@/App";
import Entry from "@/pages/Entry";

export default function EntryPage() {
  return <ProtectedRoute><Entry /></ProtectedRoute>;
}
