import { useState } from "react";
import { PAGE_SIZE } from "../components/PageControls";
import useResource from "./useResource";

const initialFilters = { search: "", typeFilter: "", genreFilter: "", sortFilter: "", showFilters: false, apply: 0 };

export default function useBrowsePage(endpoint) {
  const [filters, setDraft] = useState(initialFilters);
  const [applied, setApplied] = useState(initialFilters);
  const [offset, setOffset] = useState(0);
  const [revision, setRevision] = useState(0);
  const params = new URLSearchParams({ offset, limit: PAGE_SIZE });

  if (applied.search.trim()) params.set("q", applied.search.trim());
  if (applied.typeFilter) params.set("types", applied.typeFilter);
  if (applied.genreFilter) params.set("genre_ids", applied.genreFilter);
  if (applied.sortFilter) params.set("sort", applied.sortFilter);

  function setFilters(next) {
    setDraft(next);
    if (next.apply !== filters.apply) {
      setApplied(next);
      setOffset(0);
    }
  }

  return {
    ...useResource(`${endpoint}?${params}`, revision),
    filters, setFilters, offset, setOffset,
    reload: () => setRevision(value => value + 1),
  };
}
