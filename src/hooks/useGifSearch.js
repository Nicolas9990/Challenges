import { useCallback, useEffect, useRef, useState } from "react";
import { searchGifs } from "../services/giphy";

export function useGifSearch(initialQuery = "gatos") {
  const [request, setRequest] = useState({ query: initialQuery, version: 0 });
  const [gifs, setGifs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [hasMore, setHasMore] = useState(false);
  const loadMoreController = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    loadMoreController.current?.abort();
    setGifs([]);
    setError("");
    setHasMore(false);
    setIsLoading(true);
    setIsLoadingMore(false);

    searchGifs({ query: request.query, signal: controller.signal })
      .then(({ gifs: results, totalCount }) => {
        if (controller.signal.aborted) return;
        setGifs(results);
        setHasMore(results.length > 0 && results.length < totalCount);
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(requestError.message || "No pudimos completar la búsqueda.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => {
      controller.abort();
      loadMoreController.current?.abort();
    };
  }, [request]);

  const search = useCallback((query) => {
    const cleanQuery = query.trim().slice(0, 50);
    if (!cleanQuery) return;
    loadMoreController.current?.abort();
    setRequest((current) => ({ query: cleanQuery, version: current.version + 1 }));
  }, []);

  const loadMore = useCallback(async () => {
    if (isLoading || isLoadingMore || !hasMore || error) return;
    const controller = new AbortController();
    loadMoreController.current = controller;
    setIsLoadingMore(true);
    setError("");
    const offset = gifs.length;

    try {
      const result = await searchGifs({ query: request.query, offset, signal: controller.signal });
      if (controller.signal.aborted) return;
      setGifs((current) => {
        const ids = new Set(current.map((gif) => gif.id));
        return [...current, ...result.gifs.filter((gif) => !ids.has(gif.id))];
      });
      const nextOffset = offset + result.gifs.length;
      setHasMore(result.gifs.length > 0 && nextOffset < result.totalCount && nextOffset <= 4999);
    } catch (requestError) {
      if (!controller.signal.aborted) setError(requestError.message || "No pudimos cargar más GIFs.");
    } finally {
      if (!controller.signal.aborted) {
        setIsLoadingMore(false);
        loadMoreController.current = null;
      }
    }
  }, [error, gifs.length, hasMore, isLoading, isLoadingMore, request.query]);

  return { gifs, query: request.query, isLoading, isLoadingMore, error, hasMore, search, loadMore };
}
