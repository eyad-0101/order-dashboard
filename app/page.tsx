"use client";

import { ProtectedRoute } from "@/App";
import Home from "@/pages/Home";

export default function Page() {
  return <ProtectedRoute><Home /></ProtectedRoute>;
}
