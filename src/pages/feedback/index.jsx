import { useState, useEffect } from 'react';
import { Card, Button, PageHeader, Badge } from '@design';
import { submitFeedback, getFeedbackSummary } from '../../api/feedback.js';
import { CheckCircle2, Star, MessageSquare, Compass, ShieldCheck } from 'lucide-react';

const QUESTIONS = [
  { id: 'q1', text: 'How easy was it to understand what the site does?' },
  { id: 'q2', text: 'How easy was it to find a country and its tenders on the globe?' },
  { id: 'q3', text: 'How clear was the eligibility result and the reasons behind it?' },
  { id: 'q4', text: 'How useful was the step-by-step roadmap?' },
  { id: 'q5', text: 'How fast did the site feel?' },
];

const TRY_TASKS = [
  'Open the 3D globe and click a country (e.g. India or Germany)',
  'Open any tender and read the Procurement Rules & Laws tab',
  'Check your company eligibility and see the pass/gap breakdown',
  'Open the step-by-step roadmap to view the bidding timeline',
  'Toggle between Light and Dark mode using the header switch',
];

export default function FeedbackPage() {
  const [checkedTasks, setCheckedTasks] = useState([false, false, false, false, false]);
  const [ratings, setRatings] = useState({ q1: 5, q2: 5, q3: 5, q4: 5, q5: 5 });
  const [comment, setComment] = useState('');
  const [role, setRole] = useState('student');
  const [honeypot, setHoneypot] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    document.title = 'User Feedback & Evaluation · ATLAS';
    // Check if client already submitted
    if (localStorage.getItem('atlas_feedback_submitted') === 'true') {
      setAlreadySubmitted(true);
    }
    loadSummary();
  }, []);

  async function loadSummary() {
    try {
      const res = await getFeedbackSummary();
      if (res.ok && res.data) {
        setSummary(res.data);
      }
    } catch (_err) {
      // Summary unavailable in offline mode
    }
  }

  const toggleTask = (idx) => {
    setCheckedTasks((prev) => {
      const next = [...prev];
      next[idx] = !next[idx];
      return next;
    });
  };

  const handleRating = (qId, val) => {
    setRatings((prev) => ({ ...prev, [qId]: val }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await submitFeedback({
        q1: ratings.q1,
        q2: ratings.q2,
        q3: ratings.q3,
        q4: ratings.q4,
        q5: ratings.q5,
        comment,
        role,
        website: honeypot,
      });

      if (res.ok) {
        setSubmitted(true);
        localStorage.setItem('atlas_feedback_submitted', 'true');
        await loadSummary();
      } else if (res.status === 409) {
        setAlreadySubmitted(true);
        localStorage.setItem('atlas_feedback_submitted', 'true');
        await loadSummary();
      } else {
        setErrorMsg(res.error || 'Failed to submit feedback. Please try again.');
      }
    } catch (err) {
      setErrorMsg('Network error. Operating in offline mode.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="at-container" style={{ padding: 'var(--s-6) var(--s-4)', maxWidth: 760, margin: '0 auto' }}>
      <PageHeader
        title="Evaluator Feedback Survey"
        subtitle="Help us improve ATLAS for the final college engineering review. No names or emails are collected."
        badge={<Badge variant="accent">2-Minute Review</Badge>}
      />

      {summary && summary.n >= 1 && (
        <Card style={{ marginBottom: 'var(--s-6)', background: 'var(--surface-2)', border: '1px solid var(--line)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--s-3)' }}>
            <div>
              <span style={{ fontSize: 'var(--fs-0)', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--ink-2)', fontWeight: 600 }}>Community Feedback Counter</span>
              <h3 style={{ margin: '4px 0 0', fontSize: 'var(--fs-3)', display: 'flex', alignItems: 'center', gap: 'var(--s-2)' }}>
                <span>Verified Responses: <strong>{summary.n}</strong></span>
                <span style={{ color: 'var(--primary)', fontSize: 'var(--fs-2)' }}>★ {summary.overall}/5</span>
              </h3>
            </div>
            <div style={{ display: 'flex', gap: 'var(--s-2)', alignItems: 'center' }}>
              <ShieldCheck size={18} style={{ color: 'var(--success, #10b981)' }} />
              <span style={{ fontSize: 'var(--fs-0)', color: 'var(--ink-2)' }}>Zero Personal Data · Real Aggregate Responses</span>
            </div>
          </div>
        </Card>
      )}

      {submitted || alreadySubmitted ? (
        <Card style={{ textAlign: 'center', padding: 'var(--s-8) var(--s-4)', border: '2px solid var(--accent)' }}>
          <CheckCircle2 size={56} style={{ color: 'var(--accent)', margin: '0 auto var(--s-4)' }} />
          <h2 style={{ fontSize: 'var(--fs-4)', marginBottom: 'var(--s-2)' }}>
            {alreadySubmitted ? 'Feedback Already Submitted' : 'Thank You for Rating ATLAS!'}
          </h2>
          <p style={{ color: 'var(--ink-2)', maxWidth: 480, margin: '0 auto var(--s-4)', fontSize: 'var(--fs-1)' }}>
            Your honest rating has been recorded and will automatically flow into the college viva review report and documentation pack.
          </p>
          {summary && summary.n >= 1 && (
            <div style={{ padding: 'var(--s-4)', background: 'var(--surface-2)', borderRadius: 'var(--r-2)', maxWidth: 400, margin: '0 auto var(--s-4)' }}>
              <p style={{ margin: 0, fontWeight: 600 }}>Live Platform Stats:</p>
              <p style={{ margin: '4px 0 0', color: 'var(--ink-2)', fontSize: 'var(--fs-0)' }}>
                Responses recorded so far: <strong>{summary.n}</strong> | Overall Average: <strong>{summary.overall} / 5.0</strong>
              </p>
            </div>
          )}
          <Button variant="secondary" onClick={() => window.location.hash = '#/'}>
            Return to Homepage
          </Button>
        </Card>
      ) : (
        <>
          {/* Section 1: Try These 5 Things Checklist */}
          <Card style={{ marginBottom: 'var(--s-6)' }}>
            <h3 style={{ fontSize: 'var(--fs-2)', marginBottom: 'var(--s-2)', display: 'flex', alignItems: 'center', gap: 'var(--s-2)' }}>
              <Compass size={20} style={{ color: 'var(--accent)' }} />
              Quick Walkthrough (Try Before You Rate)
            </h3>
            <p style={{ color: 'var(--ink-2)', fontSize: 'var(--fs-0)', marginBottom: 'var(--s-3)' }}>
              Tap each item once you have tried it out on the site:
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s-2)' }}>
              {TRY_TASKS.map((task, idx) => (
                <label
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--s-3)',
                    padding: 'var(--s-2) var(--s-3)',
                    borderRadius: 'var(--r-2)',
                    background: checkedTasks[idx] ? 'var(--surface-2)' : 'transparent',
                    border: '1px solid var(--line)',
                    cursor: 'pointer',
                    userSelect: 'none',
                    fontSize: 'var(--fs-1)',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checkedTasks[idx]}
                    onChange={() => toggleTask(idx)}
                    style={{ width: 18, height: 18, accentColor: 'var(--accent)' }}
                  />
                  <span style={{ textDecoration: checkedTasks[idx] ? 'line-through' : 'none', opacity: checkedTasks[idx] ? 0.7 : 1 }}>
                    {task}
                  </span>
                </label>
              ))}
            </div>
          </Card>

          {/* Section 2: Five 1-5 Questions */}
          <form onSubmit={handleSubmit} noValidate>
            <Card style={{ marginBottom: 'var(--s-6)' }}>
              <h3 style={{ fontSize: 'var(--fs-2)', marginBottom: 'var(--s-4)', display: 'flex', alignItems: 'center', gap: 'var(--s-2)' }}>
                <Star size={20} style={{ color: 'var(--accent)' }} />
                Rate Your Experience (1 = Poor, 5 = Excellent)
              </h3>

              {QUESTIONS.map((q, qIndex) => (
                <div key={q.id} style={{ marginBottom: qIndex === QUESTIONS.length - 1 ? 0 : 'var(--s-5)' }}>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: 'var(--fs-1)', marginBottom: 'var(--s-2)' }}>
                    {qIndex + 1}. {q.text}
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 'var(--s-2)', maxWidth: 360 }}>
                    {[1, 2, 3, 4, 5].map((val) => {
                      const active = ratings[q.id] === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => handleRating(q.id, val)}
                          style={{
                            padding: '12px 0',
                            borderRadius: 'var(--r-2)',
                            border: active ? '2px solid var(--accent)' : '1px solid var(--line)',
                            background: active ? 'var(--accent)' : 'var(--surface-1)',
                            color: active ? '#ffffff' : 'var(--ink)',
                            fontWeight: 700,
                            fontSize: 'var(--fs-2)',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          {val}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </Card>

            {/* Section 3: Evaluator Role & Comments */}
            <Card style={{ marginBottom: 'var(--s-6)' }}>
              <h3 style={{ fontSize: 'var(--fs-2)', marginBottom: 'var(--s-4)', display: 'flex', alignItems: 'center', gap: 'var(--s-2)' }}>
                <MessageSquare size={20} style={{ color: 'var(--accent)' }} />
                Your Role & Comments
              </h3>

              <div style={{ marginBottom: 'var(--s-4)' }}>
                <label style={{ display: 'block', fontWeight: 600, fontSize: 'var(--fs-1)', marginBottom: 'var(--s-2)' }}>
                  Your Role
                </label>
                <div style={{ display: 'flex', gap: 'var(--s-3)' }}>
                  {[
                    { id: 'student', label: 'Classmate / Student' },
                    { id: 'faculty', label: 'Faculty / Examiner' },
                    { id: 'other', label: 'Other Reviewer' },
                  ].map((r) => (
                    <label key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 'var(--s-2)', cursor: 'pointer', fontSize: 'var(--fs-1)' }}>
                      <input
                        type="radio"
                        name="role"
                        value={r.id}
                        checked={role === r.id}
                        onChange={() => setRole(r.id)}
                      />
                      {r.label}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--s-1)' }}>
                  <label htmlFor="feedback-comment" style={{ fontWeight: 600, fontSize: 'var(--fs-1)' }}>
                    Optional Comments or Suggestions
                  </label>
                  <span style={{ fontSize: 'var(--fs-0)', color: 'var(--ink-2)' }}>
                    {comment.length} / 500
                  </span>
                </div>
                <textarea
                  id="feedback-comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value.slice(0, 500))}
                  placeholder="What worked well? What could be improved for international procurement?"
                  rows={3}
                  style={{
                    width: '100%',
                    padding: 'var(--s-2)',
                    borderRadius: 'var(--r-2)',
                    border: '1px solid var(--line)',
                    background: 'var(--surface-1)',
                    color: 'var(--ink)',
                    fontSize: 'var(--fs-1)',
                    fontFamily: 'inherit',
                  }}
                />
              </div>

              {/* Honeypot hidden input for spam defense */}
              <div style={{ display: 'none' }} aria-hidden="true">
                <input
                  type="text"
                  name="website"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>
            </Card>

            {errorMsg && (
              <div role="alert" style={{ padding: 'var(--s-3)', marginBottom: 'var(--s-4)', borderRadius: 'var(--r-2)', background: '#fee2e2', color: '#991b1b', border: '1px solid #f87171' }}>
                {errorMsg}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              disabled={loading}
              style={{ width: '100%', padding: '14px', fontSize: 'var(--fs-2)', fontWeight: 700 }}
            >
              {loading ? 'Submitting...' : 'Submit Evaluation (100% Anonymous)'}
            </Button>
          </form>
        </>
      )}
    </div>
  );
}
