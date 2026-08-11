'use client';
/** Contact form, factory contact bundle. Posts to /api/contact. */
import { useState, type FormEvent } from 'react';

export function ContactForm() {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus('sending');
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: fd.get('name'), email: fd.get('email'), message: fd.get('message') }),
      });
      if (!res.ok) throw new Error();
      setStatus('sent');
      e.currentTarget.reset();
    } catch {
      setStatus('error');
    }
  }

  if (status === 'sent') {
    return <p style={{ padding: 16 }}>Thanks, we&apos;ll get back to you soon.</p>;
  }
  return (
    <form onSubmit={onSubmit} style={{ display: 'grid', gap: 12, maxWidth: 480 }}>
      <input name="name" placeholder="Your name" required style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border, #ccc)' }} />
      <input name="email" type="email" placeholder="Your email" required style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border, #ccc)' }} />
      <textarea name="message" placeholder="Your message" required rows={5} style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border, #ccc)' }} />
      <button type="submit" disabled={status === 'sending'} style={{ padding: 12, borderRadius: 8, border: 0, background: 'var(--primary, #111)', color: 'var(--primary-foreground, #fff)', cursor: 'pointer' }}>
        {status === 'sending' ? 'Sending…' : 'Send message'}
      </button>
      {status === 'error' && <p style={{ color: '#dc2626' }}>Something went wrong. Please try again.</p>}
    </form>
  );
}
