import { useState, type FormEvent } from 'react';
import {
  useGetCompetitionsQuery,
  useGetEntriesQuery,
  useCreateEntryMutation,
  buildEntriesCsvUrl,
} from '../store';
import './EntriesPage.css';

const EntriesPage = () => {
  const [selectedCompId, setSelectedCompId] = useState('');
  const [ticketSearch, setTicketSearch] = useState('');
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [formError, setFormError] = useState('');

  const { data: competitions = [] } = useGetCompetitionsQuery();
  const [createEntry, { isLoading: isAdding }] = useCreateEntryMutation();

  const selectedComp = competitions.find((c) => c.id === selectedCompId);
  const canAddEntries = selectedComp?.status === 'published';

  const winningTicket = ticketSearch ? parseInt(ticketSearch) : undefined;
  const { data: entries = [], isLoading, isFetching } = useGetEntriesQuery(
    {
      competitionId: selectedCompId,
      ...(winningTicket != null && !isNaN(winningTicket) ? { winning_ticket: winningTicket } : {}),
    },
    { skip: !selectedCompId },
  );

  const handleCsvExport = () => {
    if (!selectedCompId) return;
    window.open(buildEntriesCsvUrl(selectedCompId), '_blank');
  };

  const handleAddEntry = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!selectedCompId || !canAddEntries) return;
    const name = userName.trim();
    const email = userEmail.trim();
    if (!name || !email) {
      setFormError('Name and email are required.');
      return;
    }
    try {
      await createEntry({
        competitionId: selectedCompId,
        data: { user_name: name, user_email: email },
      }).unwrap();
      setUserName('');
      setUserEmail('');
    } catch (err: unknown) {
      const detail =
        err && typeof err === 'object' && 'data' in err
          ? (err as { data?: { detail?: string } }).data?.detail
          : undefined;
      setFormError(
        typeof detail === 'string' ? detail : 'Could not add entry. Is the competition full?',
      );
    }
  };

  const compName = selectedComp?.title ?? selectedCompId;

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Entries</h2>
        <div className="entries-controls">
          <select
            className="field__input entries-select"
            value={selectedCompId}
            onChange={(e) => {
              setSelectedCompId(e.target.value);
              setTicketSearch('');
              setFormError('');
            }}
          >
            <option value="">— Select a competition —</option>
            {competitions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>

          {selectedCompId && (
            <input
              className="field__input"
              style={{ width: '10rem' }}
              type="number"
              min="1"
              placeholder="Find ticket #"
              value={ticketSearch}
              onChange={(e) => setTicketSearch(e.target.value)}
            />
          )}

          <button
            className="btn btn--primary"
            onClick={handleCsvExport}
            disabled={!selectedCompId}
          >
            Export CSV
          </button>
        </div>
      </div>

      {!selectedCompId && (
        <div className="empty-state">
          <p>Select a competition above to view its entries.</p>
        </div>
      )}

      {selectedCompId && (
        <section className="entries-add-section form-section">
          <h3 className="form-section__title">Add entry</h3>
          {!canAddEntries && (
            <p className="entries-add-hint">
              Only <strong>published</strong> competitions accept new entries. Publish this
              competition from the edit form first.
            </p>
          )}
          <form className="entries-add-form" onSubmit={handleAddEntry}>
            <input
              className="field__input"
              type="text"
              placeholder="Name"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              disabled={!canAddEntries || isAdding}
              autoComplete="name"
            />
            <input
              className="field__input"
              type="email"
              placeholder="Email"
              value={userEmail}
              onChange={(e) => setUserEmail(e.target.value)}
              disabled={!canAddEntries || isAdding}
              autoComplete="email"
            />
            <button
              type="submit"
              className="btn btn--secondary"
              disabled={!canAddEntries || isAdding}
            >
              {isAdding ? 'Adding…' : 'Add entry'}
            </button>
          </form>
          {formError && <p className="entries-form-error">{formError}</p>}
        </section>
      )}

      {selectedCompId && isLoading && <p style={{ color: 'var(--text)' }}>Loading…</p>}

      {selectedCompId && !isLoading && entries.length === 0 && (
        <div className="empty-state">
          <p>No entries found{ticketSearch ? ` for ticket #${ticketSearch}` : ''} in &quot;{compName}&quot;.</p>
        </div>
      )}

      {entries.length > 0 && (
        <div className="entries-table-wrap">
          <table className="entries-table" style={{ opacity: isFetching ? 0.6 : 1 }}>
            <thead>
              <tr>
                <th>Ticket #</th>
                <th>Name</th>
                <th>Email</th>
                <th>Competition</th>
                <th>Purchased At</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td className="ticket-num">#{entry.ticket_number}</td>
                  <td>{entry.user_name}</td>
                  <td>{entry.user_email}</td>
                  <td>{compName}</td>
                  <td>{new Date(entry.purchased_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default EntriesPage;
