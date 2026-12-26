import { Input } from '../../components/ui/Input.jsx'
import { useState } from 'react'
import { save } from '../../services/storage.js'
import { Modal } from '../../components/ui/Modal.jsx'
import { Signup } from './Signup.jsx'
import { authenticate } from './auth.api.js'

export function Login({ onSession, close }) {
  const [signup, setSignup] = useState(false)
  const [error, fail] = useState('')
  const [busy, wait] = useState(false)
  async function submit(e) {
    e.preventDefault()
    const values = Object.fromEntries(new FormData(e.currentTarget))
    try {
      wait(true)
      fail('')
      const session = await authenticate(signup, values)
      save('session', session, sessionStorage)
      onSession(session)
    } catch (err) {
      fail(err.message)
    } finally {
      wait(false)
    }
  }
  return (
    <Modal close={close} title={signup ? 'Join Krikbuzz' : 'Log in to Krikbuzz'}>
      <p>Make predictions, earn points and join the fan chat.</p>
      <form onSubmit={submit} className="auth">
        {signup && <Signup />}
        <Input
          label="Email"
          required
          type="email"
          name="email"
          placeholder="you@example.com"
          autoComplete="email"
        />
        <Input
          label="Password"
          required
          minLength="8"
          maxLength="128"
          name="password"
          placeholder="At least 8 characters"
          type="password"
          autoComplete={signup ? 'new-password' : 'current-password'}
        />
        {error && (
          <span role="alert" className="error">
            {error}
          </span>
        )}
        <button className="primary" disabled={busy}>
          {busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}
        </button>
      </form>
      <button
        className="textBtn"
        onClick={() => {
          setSignup(!signup)
          fail('')
        }}
      >
        {signup ? 'Already a member? Log in' : 'New here? Create account'}
      </button>
    </Modal>
  )
}
