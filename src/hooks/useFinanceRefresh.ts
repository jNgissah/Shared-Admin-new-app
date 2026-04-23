import { useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchBulkData } from '../redux/store';

/**
 * Pull-to-refresh: reload the same data bundle as the dashboard.
 */
export function useFinanceRefresh() {
  const [refreshing, setRefreshing] = useState(false);
  const dispatch = useDispatch();
  const admin = useSelector((s: any) => s.admin || {});

  const onRefresh = useCallback(async () => {
    const schoolID = admin?.schoolID;
    if (!schoolID) return;
    setRefreshing(true);
    try {
      await dispatch(fetchBulkData(schoolID) as any);
    } catch (e) {
      console.warn('useFinanceRefresh', e);
    } finally {
      setRefreshing(false);
    }
  }, [admin?.schoolID, dispatch]);

  return { refreshing, onRefresh, canRefresh: !!admin?.schoolID };
}
