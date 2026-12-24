import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { adminStore } from '../lib/adminStore.ts'
import {
  SUPPORT_TOPICS,
  collapseSpaces,
  focusFirstInvalid,
  validatePersonName,
  validateEmail,
  validateContactTopic,
  validateContactMessage,
} from '../lib/validation.ts'

const FAQ_ITEMS = [
  { q: 'Is NOMAD X1 waterproof?', a: 'It is designed to resist light rain and accidental spills, but it is not intended for complete water immersion.' },
  { q: 'What laptop size does it support?', a: 'The protected compartment supports most laptops up to 16 inches.' },
  { q: 'Can the backpack be used for travel?', a: 'Yes. Its expandable 32-litre mode is designed for short-distance and one-to-two-day travel.' },
  { q: 'Does it include a warranty?', a: 'The fictional product concept includes a two-year limited warranty.' },
  { q: 'Is this a real commercial product?', a: 'No. NOMAD X1 is a fictional product concept created for an academic website demonstration.' },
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

  const validateField = (field, value) => {
    switch (field) {
      case 'name': return validatePersonName(value, 'Full name')
      case 'email': return validateEmail(value)
      case 'topic': return validateContactTopic(value)
      case 'message': return validateContactMessage(value)
      default: return ''
    }
  }

  const validate = () => {
    const e = {}
    const nameErr = validatePersonName(form.name, 'Full name')
    if (nameErr) e.name = nameErr
    const emailErr = validateEmail(form.email)
    if (emailErr) e.email = emailErr
    const topicErr = validateContactTopic(form.topic)
    if (topicErr) e.topic = topicErr
    const msgErr = validateContactMessage(form.message)
    if (msgErr) e.message = msgErr
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    const trimmed = {
      name: collapseSpaces(form.name),
      email: form.email.trim().toLowerCase(),
      topic: form.topic.trim(),
      message: form.message.trim(),
    }
    setForm(trimmed)
    const errs = {
      ...(validatePersonName(trimmed.name, 'Full name') ? { name: validatePersonName(trimmed.name, 'Full name') } : {}),
      ...(validateEmail(trimmed.email) ? { email: validateEmail(trimmed.email) } : {}),
      ...(validateContactTopic(trimmed.topic) ? { topic: validateContactTopic(trimmed.topic) } : {}),
      ...(validateContactMessage(trimmed.message) ? { message: validateContactMessage(trimmed.message) } : {}),
    }
    setErrors(errs)
    if (Object.keys(errs).length > 0) {
      focusFirstInvalid('#contact-form')
      return
    }

    setSubmitting(true)
    try {
      await adminStore.addMessage(trimmed)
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
    if (errors[name] && !validateField(name, value)) {
      setErrors(er => ({ ...er, [name]: '' }))
    }
  }

  const handleBlur = (e) => {
    const { name, value } = e.target
    const trimmed = name === 'email'
      ? value.trim().toLowerCase()
      : name === 'name'
        ? collapseSpaces(value)
        : value.trim()
    if (trimmed !== value) {
      setForm(f => ({ ...f, [name]: trimmed }))
    }
    if (errors[name] || trimmed) {
      const msg = validateField(name, trimmed)
      setErrors(er => ({ ...er, [name]: msg }))
    }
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
                    onBlur={handleBlur}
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
                    onBlur={handleBlur}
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
                    onBlur={handleBlur}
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
                    onBlur={handleBlur}
                    aria-invalid={!!errors.message}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '12px' }}>
                    <span className="field-error" aria-live="polite">{errors.message || ''}</span>
                    <span
                      style={{
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        fontVariantNumeric: 'tabular-nums',
                        color: form.message.trim().length > 1000 ? '#b93829' : '#656a63',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {form.message.trim().length} / 1000
                    </span>
                  </div>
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
