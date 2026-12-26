import { api } from '../../services/api.js'

export const authenticate = (signup, values) => api('/api/auth/' + (signup ? 'signup' : 'login'), values)
export const getUser = () => api('/api/auth/me')
export const endSession = () => api('/api/auth/logout', {})
