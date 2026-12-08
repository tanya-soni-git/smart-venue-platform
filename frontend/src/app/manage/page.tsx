'use client';

import { useEffect, useState } from 'react';
import { apiFetch, updateEvent } from '@/lib/api';

function toDateTimeLocalInput(isoOrDate?: string | Date) {
  if (!isoOrDate) return '';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '';
  const tzOffsetMs = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tzOffsetMs).toISOString().slice(0, 16);
}

export default function ManagePage() {
  const [role, setRole] = useState('');
  const [venues, setVenues] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [venueMessage, setVenueMessage] = useState('');
  const [venueError, setVenueError] = useState('');
  const [eventMessage, setEventMessage] = useState('');
  const [eventError, setEventError] = useState('');
  const [venue, setVenue] = useState({ name: '', city: '', address: '', rows: 4, cols: 6 });
  const [event, setEvent] = useState<any>({
    title: '',
    category: 'Concert',
    eventDateTime: '',
    venueId: '',
    Platinum: 1500,
    Gold: 1000,
    Silver: 700,
    Accessible: 400
  });

  const [editingEvent, setEditingEvent] = useState<any | null>(null);
  const [editForm, setEditForm] = useState<any>({
    title: '',
    category: '',
    eventDateTime: '',
    venueId: '',
    Platinum: 1500,
    Gold: 1000,
    Silver: 700,
    Accessible: 400
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const refresh = async () => {
    setVenues(await apiFetch('/api/venues'));
    setEvents(await apiFetch('/api/events?all=true'));
  };

  useEffect(() => {
    const saved = localStorage.getItem('user');
    if (saved) setRole(JSON.parse(saved).role);
    refresh();
  }, []);

  const createVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    setVenueError('');
    setVenueMessage('');
    try {
      await apiFetch('/api/venues', { method: 'POST', body: JSON.stringify(venue) });
      setVenue({ name: '', city: '', address: '', rows: 4, cols: 6 });
      setVenueMessage('Venue created');
      await refresh();
    } catch (error: any) {
      setVenueError(error.message);
    }
  };

  const deleteVenue = async (id: number) => {
    if (!window.confirm('Delete this venue?')) return;
    setVenueError('');
    setVenueMessage('');
    try {
      await apiFetch(`/api/venues/${id}`, { method: 'DELETE' });
      setVenueMessage('Venue deleted');
      await refresh();
    } catch (error: any) {
      setVenueError(error.message);
    }
  };

  const createEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setEventError('');
    setEventMessage('');
    try {
      await apiFetch('/api/events', {
        method: 'POST',
        body: JSON.stringify({
          ...event,
          prices: {
            Platinum: event.Platinum,
            Gold: event.Gold,
            Silver: event.Silver,
            Accessible: event.Accessible
          }
        })
      });
      setEventMessage('Draft event created');
      await refresh();
    } catch (error: any) {
      setEventError(error.message);
    }
  };

  const openEditModal = (item: any) => {
    const tierMap: Record<string, number> = {
      Platinum: 1500,
      Gold: 1000,
      Silver: 700,
      Accessible: 400
    };
    if (Array.isArray(item.priceTiers)) {
      for (const tier of item.priceTiers) {
        tierMap[tier.category] = Number(tier.price);
      }
    }

    setEditingEvent(item);
    setEditForm({
      title: item.title || '',
      category: item.category || 'Concert',
      eventDateTime: toDateTimeLocalInput(item.eventDateTime),
      venueId: item.venueId ? String(item.venueId) : '',
      Platinum: tierMap.Platinum,
      Gold: tierMap.Gold,
      Silver: tierMap.Silver,
      Accessible: tierMap.Accessible
    });
  };

  const saveEventEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent) return;
    setSavingEdit(true);
    setEventError('');
    setEventMessage('');
    try {
      await updateEvent(editingEvent.id, {
        title: editForm.title,
        category: editForm.category,
        eventDateTime: editForm.eventDateTime ? new Date(editForm.eventDateTime).toISOString() : undefined,
        venueId: editForm.venueId ? Number(editForm.venueId) : undefined,
        prices: {
          Platinum: Number(editForm.Platinum),
          Gold: Number(editForm.Gold),
          Silver: Number(editForm.Silver),
          Accessible: Number(editForm.Accessible)
        }
      });
      setEditingEvent(null);
      setEventMessage('Event updated');
      await refresh();
    } catch (error: any) {
      setEventError(error.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const update = async (id: number, action: string) => {
    setEventError('');
    setEventMessage('');
    try {
      await apiFetch(`/api/events/${id}/${action}`, { method: 'PATCH' });
      setEventMessage(`Event ${action}ed`);
      await refresh();
    } catch (error: any) {
      setEventError(error.message);
    }
  };

  return (
    <>
      <h1>Manage venues & events</h1>
      <div className="split">
        {role === 'Admin' && (
          <form className="panel form-stack" onSubmit={createVenue}>
            <h2>Register venue</h2>
            {venueError && <div className="alert alert-error">{venueError}</div>}
            {venueMessage && <div className="alert">{venueMessage}</div>}
            {(['name', 'city', 'address'] as const).map((key) => (
              <div className="field-group" key={key}>
                <label className="field-label" htmlFor={`venue-${key}`}>
                  {key.charAt(0).toUpperCase() + key.slice(1)}
                </label>
                <input
                  id={`venue-${key}`}
                  className="field"
                  value={venue[key]}
                  required
                  onChange={(e) => setVenue({ ...venue, [key]: e.target.value })}
                />
              </div>
            ))}
            <div className="form-row-2">
              <div className="field-group">
                <label className="field-label" htmlFor="venue-rows">Rows</label>
                <input id="venue-rows" className="field" type="number" min="1" value={venue.rows} onChange={(e) => setVenue({ ...venue, rows: Number(e.target.value) })} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="venue-cols">Columns</label>
                <input id="venue-cols" className="field" type="number" min="1" value={venue.cols} onChange={(e) => setVenue({ ...venue, cols: Number(e.target.value) })} />
              </div>
            </div>
            <button className="button button-dark">Create venue</button>
          </form>
        )}

        <form className="panel form-stack" onSubmit={createEvent}>
          <h2>Create event</h2>
          <input className="field" placeholder="Event title" required onChange={(e) => setEvent({ ...event, title: e.target.value })} />
          <input className="field" placeholder="Category" value={event.category} onChange={(e) => setEvent({ ...event, category: e.target.value })} />
          <input className="field" type="datetime-local" required onChange={(e) => setEvent({ ...event, eventDateTime: e.target.value })} />
          <select className="field" required value={event.venueId} onChange={(e) => setEvent({ ...event, venueId: e.target.value })}>
            <option value="">Select venue</option>
            {venues.map((item) => (
              <option key={item.id} value={item.id}>{item.name} ({item.city})</option>
            ))}
          </select>
          <div className="grid">
            {['Platinum', 'Gold', 'Silver', 'Accessible'].map((tier) => (
              <input className="field" type="number" key={tier} value={event[tier]} onChange={(e) => setEvent({ ...event, [tier]: Number(e.target.value) })} />
            ))}
          </div>
          <button className="button button-success">Save draft event</button>
        </form>
      </div>

      {role === 'Admin' && (
        <div className="panel" style={{ marginTop: 20 }}>
          <h2>Manage venues</h2>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Name</th><th>City</th><th>Capacity</th><th>Actions</th></tr></thead>
              <tbody>
                {venues.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name}</td>
                    <td>{item.city}</td>
                    <td>{item.capacity}</td>
                    <td><button type="button" className="button button-danger" onClick={() => deleteVenue(item.id)}>Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="panel" style={{ marginTop: 20 }}>
        <h2>Manage events</h2>
        {eventError && <div className="alert alert-error">{eventError}</div>}
        {eventMessage && <div className="alert">{eventMessage}</div>}
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Venue</th>
                <th>Date &amp; Time</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map((item) => (
                <tr key={item.id}>
                  <td>{item.title}</td>
                  <td>{item.venue.name}</td>
                  <td>{item.eventDateTime ? new Date(item.eventDateTime).toLocaleString() : '-'}</td>
                  <td>{item.status}</td>
                  <td style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {role === 'Admin' && item.status !== 'Cancelled' && (
                      <button type="button" className="button button-dark" onClick={() => openEditModal(item)}>
                        Edit
                      </button>
                    )}
                    {item.status === 'Draft' && (
                      <button type="button" className="button button-dark" onClick={() => update(item.id, 'publish')}>
                        Publish
                      </button>
                    )}
                    {item.status !== 'Cancelled' && (
                      <button type="button" className="button button-danger" onClick={() => update(item.id, 'cancel')}>
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {role === 'Admin' && editingEvent && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            overflowY: 'auto',
            zIndex: 50
          }}
        >
          <form
            className="panel form-stack"
            onSubmit={saveEventEdit}
            style={{
              width: '100%',
              maxWidth: 520,
              maxHeight: 'calc(100vh - 32px)',
              overflowY: 'auto',
              backgroundColor: '#ffffff'
            }}
          >
            <h2>Edit event details &amp; timing</h2>
            <div className="field-group">
              <label className="field-label" htmlFor="edit-title">Event title</label>
              <input
                id="edit-title"
                className="field"
                value={editForm.title}
                required
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="edit-category">Category</label>
              <input
                id="edit-category"
                className="field"
                value={editForm.category}
                required
                onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="edit-datetime">Date &amp; timing</label>
              <input
                id="edit-datetime"
                className="field"
                type="datetime-local"
                value={editForm.eventDateTime}
                required
                onChange={(e) => setEditForm({ ...editForm, eventDateTime: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="edit-venue">Venue</label>
              <select
                id="edit-venue"
                className="field"
                value={editForm.venueId}
                required
                onChange={(e) => setEditForm({ ...editForm, venueId: e.target.value })}
              >
                <option value="">Select venue</option>
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>{v.name} ({v.city})</option>
                ))}
              </select>
            </div>
            <div className="grid">
              {['Platinum', 'Gold', 'Silver', 'Accessible'].map((tier) => (
                <div className="field-group" key={tier}>
                  <label className="field-label" htmlFor={`edit-${tier}`}>{tier}</label>
                  <input
                    id={`edit-${tier}`}
                    className="field"
                    type="number"
                    min="0"
                    value={editForm[tier]}
                    onChange={(e) => setEditForm({ ...editForm, [tier]: Number(e.target.value) })}
                  />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
              <button
                type="button"
                className="button"
                onClick={() => setEditingEvent(null)}
                disabled={savingEdit}
              >
                Close
              </button>
              <button type="submit" className="button button-success" disabled={savingEdit}>
                {savingEdit ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}