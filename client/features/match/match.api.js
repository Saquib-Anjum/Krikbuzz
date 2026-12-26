import { api } from '../../services/api.js'
import { room } from '../../constants/config.js'

export const getMatch = () => api(room)
export const simulateBall = () => api(room + '/simulate', {})
