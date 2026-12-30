import { useCallback, useEffect, useState } from 'react';
import api from './api';

/** Drafts in the active workspace. `drafts` stays null until a load succeeds. */
export function useWorkspaceDrafts() {
  const [drafts, setDrafts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/drafts');
      setDrafts(res.data?.data?.drafts || []);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load drafts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const countByStatus = (status) =>
    drafts ? drafts.filter((d) => d.status === status).length : null;

  return { drafts, setDrafts, loading, error, reload, countByStatus };
}
