"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

type NavigateOptions = { replace?: boolean };
type NavigateTarget = string | number;

function readBrowserPath(pathname: string) {
  if (typeof window === "undefined") return pathname || "/";
  return `${window.location.pathname}${window.location.search}` || pathname || "/";
}

export function useLocation(): [string, (target: NavigateTarget, options?: NavigateOptions) => void] {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const [currentPath, setCurrentPath] = useState(() => readBrowserPath(pathname));

  useEffect(() => {
    setCurrentPath(readBrowserPath(pathname));
  }, [pathname]);

  const navigate = useCallback(
    (target: NavigateTarget, options?: NavigateOptions) => {
      if (typeof target === "number") {
        if (target === -1) router.back();
        else if (target === 1) router.forward();
        return;
      }
      if (options?.replace) router.replace(target);
      else router.push(target);
    },
    [router],
  );

  return [currentPath, navigate];
}
