import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { adminStore } from '../lib/adminStore.ts'

const FAQ_ITEMS = [
  { q: 'Is NOMAD X1 waterproof?', a: 'It is designed to resist light rain and accidental spills, but it is not intended for complete water immersion.' },
  { q: 'What laptop size does it support?', a: 'The protected compartment supports most laptops up to 16 inches.' },
  { q: 'Can the backpack be used for travel?', a: 'Yes. Its expandable 32-litre mode is designed for short-distance and one-to-two-day travel.' },
  { q: 'Does it include a warranty?', a: 'The fictional product concept includes a two-year limited warranty.' },
  { q: 'Is this a real commercial product?', a: 'No. NOMAD X1 is a fictional product concept created for an academic website demonstration.' },
]

const SUPPORT_TOPICS = [
  'Product question',
  'Order & shipping support',
  'Warranty & repairs',
  'Partnership',
  'General enquiry',
]

function FAQItem({ q, a }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={`faq-item${open ? ' open' : ''}`}>
      <button
        type="button"
        className="faq-question"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
      >
        {q}
        <span>{open ? '－' : '＋'}</span>
      </button>
      <div className="faq-answer">
        <div>
          <p>{a}</p>
        </div>
      </div>
    </div>
  )
}

export default function Contact() {
  const location = useLocation()
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState({})
  const [form, setForm] = useState({
    name: '',
    email: '',
    topic: '',
    message: '',
  })

  // Prefill support topic from query string if provided
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const rawTopic = params.get('topic') || params.get('type')
    if (rawTopic) {
      const matched = SUPPORT_TOPICS.find(
        t => t.toLowerCase() === rawTopic.trim().toLowerCase()
      )
      if (matched) {
        setForm(f => ({ ...f, topic: matched }))
      }
    }
  }, [location.search])

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'This field is required.'
    if (!form.email.trim()) e.email = 'This field is required.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      e.email = 'Enter a valid email address.'
    }
    if (!form.topic) e.topic = 'Please select a topic.'
    if (!form.message.trim()) e.message = 'This field is required.'
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    const errs = validate()
    setErrors(errs)
    if (Object.keys(errs).length > 0) return

    setSubmitting(true)
    try {
      await adminStore.addMessage({
        name: form.name,
        email: form.email,
        topic: form.topic,
        message: form.message,
      })
      setSubmitted(true)
    } catch (err) {
      setErrors({ message: err?.message || 'Unable to send message right now.' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm(f => ({ ...f, [name]: value }))
    if (errors[name]) setErrors(er => ({ ...er, [name]: '' }))
  }

  return (
    <main>
      {/* ─── Page Hero ─── */}
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">Contact NOMAD</p>
          <h1>Customer support &amp; enquiries.</h1>
          <p className="lede light-copy">
            Have a product question, warranty request or general enquiry? Send us a message below.
          </p>
        </div>
      </section>

      {/* ─── Form + Details ─── */}
      <section className="section">
        <div className="container contact-grid">
          <div>
            {!submitted ? (
              <form id="contact-form" className="contact-form" noValidate onSubmit={handleSubmit}>
                {/* Name */}
                <div className="field">
                  <label htmlFor="name">Full Name *</label>
                  <input
                    id="name"
                    name="name"
                    autoComplete="name"
                    required
                    value={form.name}
                    onChange={handleChange}
                    aria-invalid={!!errors.name}
                  />
                  <span className="field-error" aria-live="polite">{errors.name || ''}</span>
                </div>

                {/* Email */}
                <div className="field">
                  <label htmlFor="email">Email Address *</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={form.email}
                    onChange={handleChange}
                    aria-invalid={!!errors.email}
                  />
                  <span className="field-error" aria-live="polite">{errors.email || ''}</span>
                </div>

                {/* Topic */}
                <div className="field full">
                  <label htmlFor="topic">Topic *</label>
                  <select
                    id="topic"
                    name="topic"
                    required
                    value={form.topic}
                    onChange={handleChange}
                    aria-invalid={!!errors.topic}
                  >
                    <option value="">Choose a topic</option>
                    {SUPPORT_TOPICS.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                  <span className="field-error" aria-live="polite">{errors.topic || ''}</span>
                </div>

                {/* Message */}
                <div className="field full">
                  <label htmlFor="message">Message *</label>
                  <textarea
                    id="message"
                    name="message"
                    required
                    placeholder="Tell us how we can help."
                    value={form.message}
                    onChange={handleChange}
                    aria-invalid={!!errors.message}
                  />
                  <span className="field-error" aria-live="polite">{errors.message || ''}</span>
                </div>

                {/* Submit */}
                <div className="field full">
                  <button className="btn btn-primary" type="submit" disabled={submitting}>
                    {submitting ? 'Sending...' : 'Send Message'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="success show" tabIndex={-1} role="status">
                <h3>Message received.</h3>
                <p>Thank you for reaching out. Our support team will get back to you shortly.</p>
                <button
                  id="send-another"
                  className="btn btn-dark"
                  type="button"
                  onClick={() => {
                    setSubmitted(false)
                    setForm({ name: '', email: '', topic: '', message: '' })
                  }}
                >
                  Send another message
                </button>
              </div>
            )}
          </div>

          <aside className="contact-details">
            <p className="eyebrow">Support details</p>
            <h2 style={{ fontSize: '2.4rem' }}>Contact details</h2>
            <dl>
              <dt>Email</dt>
              <dd>contact@nomadcarry.com</dd>
              <dt>Phone</dt>
              <dd>+91 90000 00000</dd>
              <dt>Location</dt>
              <dd>Bengaluru, India</dd>
              <dt>Business hours</dt>
              <dd>Monday–Friday<br />9:00 AM–6:00 PM</dd>
            </dl>
            <small>These details are fictional and provided only for this academic demonstration.</small>
          </aside>
        </div>
      </section>

      {/* ─── FAQ ─── */}
      <section className="section">
        <div className="container">
          <p className="eyebrow">Frequently asked questions</p>
          <h2>Useful answers, before you ask.</h2>
          <div className="faq">
            {FAQ_ITEMS.map(({ q, a }) => <FAQItem key={q} q={q} a={a} />)}
          </div>
        </div>
      </section>
    </main>
  )
}
