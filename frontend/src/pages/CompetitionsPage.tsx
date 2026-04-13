import { Link } from 'react-router-dom';
import {
  useGetCompetitionsQuery,
  useDeleteCompetitionMutation,
  useAppSelector,
  useAppDispatch,
  selectStatusFilter,
  setStatusFilter,
} from '../store';
import { resolveMediaUrl } from '../constants';
import type { Competition, CompetitionStatus } from '../types';
import './CompetitionsPage.css';

type StatusFilter = 'all' | CompetitionStatus;

const statusBadge = (status: CompetitionStatus) => (
  <span className={`badge badge--${status}`}>
    {status === 'published' ? 'Published' : 'Draft'}
  </span>
);

const CompetitionsPage = () => {
  const dispatch = useAppDispatch();
  const statusFilter = useAppSelector(selectStatusFilter);

  const { data: competitions = [], isLoading, isError } = useGetCompetitionsQuery(
    statusFilter !== 'all' ? { status: statusFilter } : undefined,
  );

  const [deleteCompetition, { isLoading: isDeleting }] = useDeleteCompetitionMutation();

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this competition? This cannot be undone.')) return;
    await deleteCompetition(id);
  };

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Competitions</h2>
        <div style={{ display: 'flex', gap: '0.625rem', alignItems: 'center' }}>
          <select
            className="field__input"
            style={{ width: 'auto' }}
            value={statusFilter}
            onChange={(e) => dispatch(setStatusFilter(e.target.value as StatusFilter))}
          >
            <option value="all">All</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
          <Link to="/competitions/new" className="btn btn--primary">
            + New Competition
          </Link>
        </div>
      </div>

      {isLoading && <p style={{ color: 'var(--text)' }}>Loading…</p>}
      {isError && <p style={{ color: '#ef4444' }}>Failed to load competitions.</p>}

      {!isLoading && competitions.length === 0 && (
        <div className="empty-state">
          <p>No competitions yet.</p>
          <Link to="/competitions/new" className="btn btn--primary">
            Create your first competition
          </Link>
        </div>
      )}

      {competitions.length > 0 && (
        <div className="competition-list">
          {competitions.map((comp: Competition) => (
            <div key={comp.id} className="competition-card">
              {comp.cover_image_url && (
                <img
                  src={resolveMediaUrl(comp.cover_image_url)}
                  alt={comp.title}
                  className="competition-card__image"
                />
              )}
              <div className="competition-card__body">
                <div className="competition-card__meta">
                  {statusBadge(comp.status)}
                  <span className="competition-card__date">
                    Ends {new Date(comp.end_date).toLocaleDateString()}
                  </span>
                </div>
                <h3 className="competition-card__title">{comp.title}</h3>
                <p className="competition-card__desc">{comp.short_description}</p>
                <div className="competition-card__stats">
                  <span>£{parseFloat(comp.ticket_price).toFixed(2)} / ticket</span>
                  <span>
                    {comp.tickets_sold} / {comp.total_tickets} tickets sold
                  </span>
                </div>
              </div>
              <div className="competition-card__actions">
                <Link to={`/competitions/${comp.id}/edit`} className="btn btn--secondary">
                  Edit
                </Link>
                <button
                  onClick={() => handleDelete(comp.id)}
                  className="btn btn--danger"
                  disabled={isDeleting}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CompetitionsPage;
