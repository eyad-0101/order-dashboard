"use client";

import React from "react";
import { useEffect } from "react";

const GENERIC_MESSAGE = "تعذر تحميل بيانات التحصيل الآن. يرجى المحاولة مرة أخرى.";

// Shows a friendly Arabic message to the user regardless of what the
// underlying error was (network errors, tRPC error shapes, etc. are
// rarely in Arabic and would look broken in the UI). The original error
// is still logged to the console so it isn't lost for debugging —
// previously it was silently swallowed whenever it wasn't Arabic text.
export function ErrorNotice({ text }: { text: string }) {
  const isArabicMessage = /[\u0600-\u06FF]/.test(text);

  useEffect(() => {
    if (!isArabicMessage) {
      console.error("[ExcelCollectionSheet] dashboard query failed:", text);
    }
  }, [text, isArabicMessage]);

  return (
    <div className="rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
      {isArabicMessage ? text : GENERIC_MESSAGE}
    </div>
  );
}
