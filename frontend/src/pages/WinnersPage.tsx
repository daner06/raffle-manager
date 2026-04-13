import { useState } from 'react';
import {
  useGetCompetitionsQuery,
  useAnnounceWinnerMutation,
  useAppSelector,
  selectAnnouncedWinners,
} from '../store';
import './WinnersPage.css';

const WinnersPage = () => {
  const [selectedCompId, setSelectedCompId] = useState('');
  const [apiError, setApiError] = useState('');

  const { data: competitions = [] } = useGetCompetitionsQuery();
  const [announceWinner, { isLoading: isAnnouncing, data: latestWinner }] =
    useAnnounceWinnerMutation();
  const announcedWinners = useAppSelector(selectAnnouncedWinners);

  const handleAnnounce = async () => {
    setApiError('');
    if (!selectedCompId) {
      setApiError('Please select a competition.');
      return;
    }
    try {
      await announceWinner(selectedCompId).unwrap();
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'data' in err
          ? (err as { data?: { detail?: string } }).data?.detail
          : undefined;
      setApiError(msg ?? 'Failed to announce winner. The competition may have no entries or a winner may already exist.');
    }
  };

  const selectedComp = competitions.find((c) => c.id === selectedCompId);

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Winners</h2>
      </div>

      <div className="winners-layout">
        <section className="form-section winners-announce">
          <h3 className="form-section__title">Pick a Winner</h3>

          <div className="field">
            <label className="field__label">Competition</label>
            <select
              className="field__input"
              value={selectedCompId}
              onChange={(e) => {
                setSelectedCompId(e.target.value);
                setApiError('');
              }}
            >
              <option value="">— Select competition —</option>
              {competitions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          {selectedComp && (
            <p style={{ fontSize: '0.8125rem', color: 'var(--text)', margin: 0 }}>
              {selectedComp.tickets_sold} entries · {selectedComp.total_tickets} total tickets
            </p>
          )}

          {apiError && <p className="winners-error">{apiError}</p>}

          <button
            className="btn btn--primary"
            onClick={handleAnnounce}
            disabled={isAnnouncing || !selectedCompId}
          >
            {isAnnouncing ? 'Picking…' : 'Pick Random Winner'}
          </button>

          {latestWinner && (
            <div className="winner-result">
              <div className="winner-result__ticket">#{latestWinner.winning_ticket_number}</div>
              <div className="winner-result__info">
                <strong>{latestWinner.entry.user_name}</strong>
                <span>{latestWinner.entry.user_email}</span>
                <span className="winner-result__note">
                  Winner announcement email logged to console.
                </span>
              </div>
            </div>
          )}
        </section>

        <section className="form-section">
          <h3 className="form-section__title">Announced This Session</h3>
          {announcedWinners.length === 0 ? (
            <p className="winners-empty">No winners announced yet.</p>
          ) : (
            <div className="past-winners-list">
              {announcedWinners.map((w) => {
                const comp = competitions.find((c) => c.id === w.competition_id);
                return (
                  <div key={w.id} className="past-winner-item">
                    <div className="past-winner-item__ticket">#{w.winning_ticket_number}</div>
                    <div className="past-winner-item__body">
                      <span className="past-winner-item__comp">{comp?.title ?? w.competition_id}</span>
                      <span className="past-winner-item__name">
                        {w.entry.user_name} — {w.entry.user_email}
                      </span>
                      <span className="past-winner-item__date">
                        {new Date(w.announced_at).toLocaleString()}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default WinnersPage;
