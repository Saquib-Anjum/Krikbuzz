import { api } from '../../services/api.js'
import { room } from '../../constants/config.js'

export const askQuestion = (question) => api(room + '/ask', { question })
