/**
 * The citizen's home feed: their own issues (filtered, sorted, paged, or a
 * search), the issues they follow, and their ward's health.
 *
 * It loads when the screen gains focus and whenever a filter changes. The
 * newest load wins: a filter changed while a load was still running used to
 * be dropped, so the list could show results for the old filter.
 */

import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { toApiError, type ApiError } from '@civic/api-client';
import type { IssuePriority, IssueResponse, IssueStatus, WardHealthResponse } from '@civic/api-types';

import { haptics } from '../../../lib/haptics';
import { notify, notifyError } from '../../../lib/notify';
import { logger } from '../../../utils/logger';
import { issuesApi, type IssueSort } from '../issues.api';

export interface FeedFilters {
  status: IssueStatus | null;
  priority: IssuePriority | null;
  sort: IssueSort;
}

export const DEFAULT_FEED_FILTERS: FeedFilters = { status: null, priority: null, sort: 'newest' };

const PAGE_SIZE = 20;
const FOLLOWING_PAGE_SIZE = 50;
const MIN_SEARCH_LENGTH = 2;

function toListParams(filters: FeedFilters, page: number) {
  return {
    page,
    size: PAGE_SIZE,
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.priority ? { priority: filters.priority } : {}),
    sort: filters.sort,
  };
}

export function useHomeFeed(wardName: string | null | undefined) {
  const [filters, setFilters] = useState<FeedFilters>(DEFAULT_FEED_FILTERS);
  const [issues, setIssues] = useState<IssueResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [nextPage, setNextPage] = useState(2);
  const [isSearchResult, setIsSearchResult] = useState(false);
  const [following, setFollowing] = useState<IssueResponse[]>([]);
  const [wardHealth, setWardHealth] = useState<WardHealthResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const latestLoad = useRef(0);

  const loadAll = useCallback(async () => {
    const loadNumber = ++latestLoad.current;
    const isLatest = () => latestLoad.current === loadNumber;

    const loadIssues = issuesApi
      .list(toListParams(filters, 1))
      .then((page) => {
        if (!isLatest()) return;
        setIssues(page.items);
        setTotal(page.total);
        setNextPage(2);
        setIsSearchResult(false);
        setError(null);
      })
      .catch((loadError: unknown) => {
        // A failed load is an error state with a retry, never an empty list
        // that reads as "you have not reported anything".
        const apiError = toApiError(loadError);
        logger.warn('HomeFeed', `Issue list failed: ${apiError.message}`);
        if (isLatest()) setError(apiError);
      });

    const loadFollowing = issuesApi
      .listFollowing({ page: 1, size: FOLLOWING_PAGE_SIZE })
      .then((page) => isLatest() && setFollowing(page.items))
      .catch((loadError: unknown) => logger.warn('HomeFeed', `Following list failed: ${toApiError(loadError).message}`));

    // The banner is supplementary; without it the feed still works.
    const loadWardHealth = wardName
      ? issuesApi
          .getWardHealth(wardName)
          .then((health) => isLatest() && setWardHealth(health))
          .catch(() => isLatest() && setWardHealth(null))
      : Promise.resolve();

    await Promise.all([loadIssues, loadFollowing, loadWardHealth]);
    if (isLatest()) setIsLoading(false);
  }, [filters, wardName]);

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [loadAll]),
  );

  const changeFilters = (changes: Partial<FeedFilters>) => {
    haptics.selection();
    setIsLoading(true);
    setFilters((current) => ({ ...current, ...changes }));
  };

  const refresh = async () => {
    haptics.tap();
    setIsRefreshing(true);
    await loadAll();
    setIsRefreshing(false);
  };

  const retry = async () => {
    setIsLoading(true);
    await loadAll();
  };

  const hasMore = !isSearchResult && issues.length < total;

  const loadMore = async () => {
    if (!hasMore || isLoadingMore || isLoading) return;
    setIsLoadingMore(true);
    const loadNumber = latestLoad.current;
    try {
      const page = await issuesApi.list(toListParams(filters, nextPage));
      if (latestLoad.current !== loadNumber) return;
      setIssues((current) => [...current, ...page.items]);
      setTotal(page.total);
      setNextPage((current) => current + 1);
    } catch (loadError) {
      notifyError(loadError, 'Could not load more issues.');
    } finally {
      setIsLoadingMore(false);
    }
  };

  const search = async (text: string) => {
    const searchText = text.trim();
    if (!searchText) {
      loadAll();
      return;
    }
    if (searchText.length < MIN_SEARCH_LENGTH) {
      notify.info('Type at least two characters to search.');
      return;
    }
    const loadNumber = ++latestLoad.current;
    try {
      const page = await issuesApi.search(searchText, { page: 1, size: PAGE_SIZE });
      if (latestLoad.current !== loadNumber) return;
      setIssues(page.items);
      setIsSearchResult(true);
      setError(null);
    } catch (searchError) {
      notifyError(searchError, 'Search failed.');
    }
  };

  const updateIssueInList = (issueId: string, changes: Partial<IssueResponse>) =>
    setIssues((current) => current.map((issue) => (issue.id === issueId ? { ...issue, ...changes } : issue)));

  const rate = async (issue: IssueResponse, stars: number) => {
    haptics.tap();
    try {
      await issuesApi.update(issue.id, { citizen_rating: stars });
      updateIssueInList(issue.id, { citizen_rating: stars });
      haptics.success();
    } catch (rateError) {
      haptics.error();
      notifyError(rateError, 'Could not save your rating.');
    }
  };

  const close = async (issue: IssueResponse) => {
    haptics.press();
    try {
      await issuesApi.update(issue.id, { status: 'closed' });
      updateIssueInList(issue.id, { status: 'closed' });
      haptics.success();
      notify.success('Issue closed');
    } catch (closeError) {
      haptics.error();
      notifyError(closeError, 'Could not close the issue.');
    }
  };

  return {
    filters,
    issues,
    following,
    wardHealth,
    isLoading,
    isRefreshing,
    isLoadingMore,
    isSearchResult,
    hasMore,
    error,
    changeFilters,
    refresh,
    retry,
    loadMore,
    search,
    reload: loadAll,
    rate,
    close,
  };
}
