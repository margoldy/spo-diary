import { useEffect, useState } from "react";
import { api } from "./client";

export default function useResource(path, revision = 0) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api(path, { signal: controller.signal }).then(
      data => {
        if (!controller.signal.aborted) setResult({ path, revision, data });
      },
      error => {
        if (!controller.signal.aborted) setResult({ path, revision, error: error.message });
      },
    );
    return () => controller.abort();
  }, [path, revision]);

  if (!path) return {};
  return result?.path === path && result.revision === revision ? result : { loading: true };
}
