import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  useGetCompetitionByIdQuery,
  useCreateCompetitionMutation,
  useUpdateCompetitionMutation,
  useUploadImageMutation,
} from '../store';
import { resolveMediaUrl } from '../constants';
import type { CompetitionCreate, CompetitionStatus } from '../types';
import './CompetitionFormPage.css';

type FormState = Omit<CompetitionCreate, 'ticket_price' | 'total_tickets' | 'gallery_image_urls'> & {
  ticket_price: number;
  total_tickets: number;
  gallery_image_urls: string[];
};

const empty: FormState = {
  title: '',
  short_description: '',
  full_description: '',
  cover_image_url: null,
  gallery_image_urls: [],
  ticket_price: 1,
  total_tickets: 100,
  start_date: '',
  end_date: '',
  status: 'draft',
};

/** Convert ISO datetime string → datetime-local input value */
const toDatetimeLocal = (iso: string): string => {
  if (!iso) return '';
  return iso.slice(0, 16);
};

/** Convert datetime-local input value → ISO string */
const toIso = (local: string): string => (local ? new Date(local).toISOString() : '');

const CompetitionFormPage = () => {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const { data: existing } = useGetCompetitionByIdQuery(id!, { skip: !isEditing });
  const [createCompetition, { isLoading: isCreating }] = useCreateCompetitionMutation();
  const [updateCompetition, { isLoading: isUpdating }] = useUpdateCompetitionMutation();
  const [uploadImage, { isLoading: isUploading }] = useUploadImageMutation();

  const [form, setForm] = useState<FormState>(empty);
  const [error, setError] = useState('');
  const coverInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (existing) {
      setForm({
        title: existing.title,
        short_description: existing.short_description,
        full_description: existing.full_description,
        cover_image_url: existing.cover_image_url,
        gallery_image_urls: existing.gallery_image_urls ?? [],
        ticket_price: parseFloat(existing.ticket_price),
        total_tickets: existing.total_tickets,
        start_date: toDatetimeLocal(existing.start_date),
        end_date: toDatetimeLocal(existing.end_date),
        status: existing.status,
      });
    }
  }, [existing]);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const { url } = await uploadImage(fd).unwrap();
      setField('cover_image_url', url);
    } catch {
      setError('Cover image upload failed.');
    }
    e.target.value = '';
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    for (const file of files) {
      const fd = new FormData();
      fd.append('file', file);
      try {
        const { url } = await uploadImage(fd).unwrap();
        setForm((prev) => ({ ...prev, gallery_image_urls: [...prev.gallery_image_urls, url] }));
      } catch {
        setError('Gallery image upload failed.');
      }
    }
    e.target.value = '';
  };

  const removeGalleryImage = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      gallery_image_urls: prev.gallery_image_urls.filter((_, i) => i !== idx),
    }));
  };

  const save = async (status: CompetitionStatus) => {
    setError('');
    const payload: CompetitionCreate = {
      ...form,
      start_date: toIso(form.start_date),
      end_date: toIso(form.end_date),
      status,
    };
    try {
      if (isEditing) {
        await updateCompetition({ id: id!, data: payload }).unwrap();
      } else {
        await createCompetition(payload).unwrap();
      }
      navigate('/');
    } catch {
      setError('Failed to save competition. Please check the form and try again.');
    }
  };

  const isSaving = isCreating || isUpdating;

  return (
    <div className="form-page">
      <div className="page-header">
        <h2 className="page-title">{isEditing ? 'Edit Competition' : 'New Competition'}</h2>
      </div>

      <form className="comp-form" onSubmit={(e) => e.preventDefault()}>

        {/* Basic info */}
        <section className="form-section">
          <h3 className="form-section__title">Basic Info</h3>

          <div className="field">
            <label className="field__label">Title *</label>
            <input
              className="field__input"
              type="text"
              value={form.title}
              onChange={(e) => setField('title', e.target.value)}
              placeholder="Competition title"
              required
            />
          </div>

          <div className="field">
            <label className="field__label">Short Description</label>
            <input
              className="field__input"
              type="text"
              value={form.short_description}
              onChange={(e) => setField('short_description', e.target.value)}
              placeholder="One-line summary shown in the list"
            />
          </div>

          <div className="field">
            <label className="field__label">Full Description</label>
            <textarea
              className="field__input field__textarea"
              value={form.full_description}
              onChange={(e) => setField('full_description', e.target.value)}
              placeholder="Detailed competition description…"
              rows={5}
            />
          </div>
        </section>

        {/* Images */}
        <section className="form-section">
          <h3 className="form-section__title">Images</h3>

          <div className="field">
            <label className="field__label">Cover Image</label>
            {form.cover_image_url && (
              <div className="image-thumb" style={{ marginBottom: '0.5rem' }}>
                <img src={resolveMediaUrl(form.cover_image_url)} alt="Cover" />
                <button
                  type="button"
                  className="image-thumb__remove"
                  onClick={() => setField('cover_image_url', null)}
                  aria-label="Remove cover image"
                >
                  ×
                </button>
              </div>
            )}
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => coverInputRef.current?.click()}
              disabled={isUploading}
            >
              {isUploading ? 'Uploading…' : '+ Upload cover'}
            </button>
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              onChange={handleCoverUpload}
              style={{ display: 'none' }}
            />
          </div>

          <div className="field">
            <label className="field__label">Gallery Images</label>
            <div className="image-grid">
              {form.gallery_image_urls.map((src, idx) => (
                <div key={idx} className="image-thumb">
                  <img src={resolveMediaUrl(src)} alt={`Gallery ${idx + 1}`} />
                  <button
                    type="button"
                    className="image-thumb__remove"
                    onClick={() => removeGalleryImage(idx)}
                    aria-label="Remove image"
                  >
                    ×
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="image-add-btn"
                onClick={() => galleryInputRef.current?.click()}
                disabled={isUploading}
              >
                {isUploading ? '…' : '+ Add'}
              </button>
            </div>
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleGalleryUpload}
              style={{ display: 'none' }}
            />
          </div>
        </section>

        {/* Pricing & Tickets */}
        <section className="form-section">
          <h3 className="form-section__title">Pricing &amp; Tickets</h3>
          <div className="field-row">
            <div className="field">
              <label className="field__label">Ticket Price (£) *</label>
              <input
                className="field__input"
                type="number"
                min="0.01"
                step="0.01"
                value={form.ticket_price}
                onChange={(e) => setField('ticket_price', parseFloat(e.target.value) || 0)}
                required
              />
            </div>
            <div className="field">
              <label className="field__label">Total Tickets *</label>
              <input
                className="field__input"
                type="number"
                min="1"
                step="1"
                value={form.total_tickets}
                onChange={(e) => setField('total_tickets', parseInt(e.target.value) || 1)}
                required
              />
            </div>
          </div>
        </section>

        {/* Dates */}
        <section className="form-section">
          <h3 className="form-section__title">Dates</h3>
          <div className="field-row">
            <div className="field">
              <label className="field__label">Start Date *</label>
              <input
                className="field__input"
                type="datetime-local"
                value={form.start_date}
                onChange={(e) => setField('start_date', e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label className="field__label">End Date *</label>
              <input
                className="field__input"
                type="datetime-local"
                value={form.end_date}
                onChange={(e) => setField('end_date', e.target.value)}
                required
              />
            </div>
          </div>
        </section>

        {error && <p style={{ color: '#ef4444', margin: 0 }}>{error}</p>}

        {/* Actions */}
        <div className="form-actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => navigate('/')}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => save('draft')}
            disabled={isSaving}
          >
            {isSaving ? 'Saving…' : 'Save as Draft'}
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => save('published')}
            disabled={isSaving}
          >
            {isSaving ? 'Saving…' : 'Publish'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CompetitionFormPage;
