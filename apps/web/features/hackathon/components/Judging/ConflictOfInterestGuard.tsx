'use client';

import { useEffect, useState } from 'react';
import { useApi } from '../../../../lib/api';

export function ConflictOfInterestGuard({
  submissionId,
  children,
}: {
  submissionId: string;
  children: React.ReactNode;
}) {
  const { fetchApi, userId } = useApi();
  const [blocked, setBlocked] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchApi(
      `/hackathon-judging/judging/conflicts?submission_id=${encodeURIComponent(submissionId)}&judge_user_id=${encodeURIComponent(userId)}`,
    ).then((res) => {
      if (cancelled) return;
      const data = res.data as { blocked?: boolean } | null;
      setBlocked(Boolean(data?.blocked));
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [submissionId, userId, fetchApi]);

  if (loading) return <p className="hq-text-muted">Checking conflict of interest...</p>;
  if (blocked) {
    return (
      <div className="hq-alert hq-alert-warning">
        Conflict of interest detected — you're a member of this submission's team and cannot score it.
      </div>
    );
  }
  return <>{children}</>;
}
