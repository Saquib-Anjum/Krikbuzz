import { Input } from '../../components/ui/Input.jsx'
export function Signup() {
  return (
    <Input
      label="Name"
      required
      maxLength="36"
      name="name"
      placeholder="Your name"
      autoComplete="name"
    />
  )
}
