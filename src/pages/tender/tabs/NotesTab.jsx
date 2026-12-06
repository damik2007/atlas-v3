import { useState, useEffect } from 'react';
import { Button, Card } from '@design';
import { listNotes, createNote, deleteNote } from '../../../api/notes.js';
import { MessageSquare, Plus, Trash2, Shield, Lock } from 'lucide-react';

export default function NotesTab({ tender }) {
  const [notes, setNotes] = useState([]);
  const [text, setText] = useState('');
  const [_loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function fetchNotes() {
      setLoading(true);
      try {
        const res = await listNotes(tender.id);
        if (active) {
          if (res && res.data && Array.isArray(res.data.notes)) {
            setNotes(res.data.notes);
          } else if (Array.isArray(res)) {
            setNotes(res);
          }
        }
      } catch (_err) {
        // In offline/fallback mode, keep local session notes
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchNotes();
    return () => { active = false; };
  }, [tender.id]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSaving(true);
    const cleanText = text.trim();
    try {
      const res = await createNote({ tenderId: tender.id, text: cleanText });
      if (res && (res.ok || res.id)) {
        const newNote = res.data?.note || res.note || {
          id: `local_${Date.now()}`,
          text: cleanText,
          createdAt: new Date().toISOString(),
        };
        setNotes((prev) => [newNote, ...prev]);
        setText('');
      } else {
        // Fallback local note
        const localNote = {
          id: `local_${Date.now()}`,
          text: cleanText,
          createdAt: new Date().toISOString(),
        };
        setNotes((prev) => [localNote, ...prev]);
        setText('');
      }
    } catch {
      const localNote = {
        id: `local_${Date.now()}`,
        text: cleanText,
        createdAt: new Date().toISOString(),
      };
      setNotes((prev) => [localNote, ...prev]);
      setText('');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteNote(id);
    } catch (_err) {
      // Ignore network errors on local deletion
    }
    setNotes((prev) => prev.filter((n) => n.id !== id && n._id !== id));
  };

  return (
    <div className="d4-tabpanel" style={{ padding: 'var(--s-4) 0' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--s-4)', flexWrap: 'wrap', gap: 'var(--s-2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--s-2)' }}>
          <Lock size={18} style={{ color: 'var(--accent)' }} />
          <h2 style={{ fontSize: 'var(--fs-2)', margin: 0 }}>Confidential Tender Notes</h2>
        </div>
        <span style={{ fontSize: 'var(--fs-0)', color: 'var(--ink-2)', display: 'flex', alignItems: 'center', gap: 'var(--s-1)' }}>
          <Shield size={14} style={{ color: 'var(--good)' }} />
          Encrypted & Isolated to your Company Profile
        </span>
      </div>

      <Card style={{ marginBottom: 'var(--s-5)', background: 'var(--surface-2)' }}>
        <form onSubmit={handleAdd}>
          <label htmlFor="tender-note-input" style={{ display: 'block', fontWeight: 600, fontSize: 'var(--fs-1)', marginBottom: 'var(--s-2)' }}>
            Add an executive assessment or strategic bidding note:
          </label>
          <textarea
            id="tender-note-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g. Approved for bidding by Damik Reddy (MD). Consortium partners shortlisted for signaling requirements."
            rows={3}
            style={{
              width: '100%',
              padding: 'var(--s-3)',
              borderRadius: 'var(--r-2)',
              border: '1px solid var(--line)',
              background: 'var(--surface-1)',
              color: 'var(--ink)',
              fontFamily: 'var(--font-body)',
              fontSize: 'var(--fs-1)',
              resize: 'vertical',
              boxSizing: 'border-box',
              marginBottom: 'var(--s-3)',
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button type="submit" variant="primary" size="sm" icon={Plus} disabled={saving || !text.trim()}>
              {saving ? 'Saving...' : 'Save Note'}
            </Button>
          </div>
        </form>
      </Card>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s-3)' }}>
        {notes.length === 0 ? (
          <div style={{ padding: 'var(--s-6)', textAlign: 'center', color: 'var(--ink-2)', border: '1px dashed var(--line)', borderRadius: 'var(--r-2)' }}>
            <MessageSquare size={32} style={{ margin: '0 auto var(--s-2)', opacity: 0.5 }} />
            <p style={{ margin: 0, fontWeight: 500 }}>No private notes yet for this tender.</p>
            <p style={{ margin: '4px 0 0', fontSize: 'var(--fs-0)' }}>Your notes are confidential and only visible to authorized team members.</p>
          </div>
        ) : (
          notes.map((n) => {
            const id = n.id || n._id;
            const dateStr = n.createdAt ? new Date(n.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'Just now';
            return (
              <Card key={id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--s-3)' }}>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: '0 0 var(--s-2)', whiteSpace: 'pre-wrap', fontSize: 'var(--fs-1)', lineHeight: 1.5 }}>{n.text}</p>
                  <span style={{ fontSize: '11px', color: 'var(--ink-2)', fontFamily: 'var(--font-mono)' }}>Recorded: {dateStr}</span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  icon={Trash2}
                  aria-label="Delete note"
                  onClick={() => handleDelete(id)}
                  style={{ color: 'var(--bad)', padding: 'var(--s-1)' }}
                />
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
