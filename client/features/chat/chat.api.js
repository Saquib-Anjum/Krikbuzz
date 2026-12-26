import { api } from '../../services/api.js'
import { room } from '../../constants/config.js'

export const sendMessage = (text) => api(room + '/chat', { text })
