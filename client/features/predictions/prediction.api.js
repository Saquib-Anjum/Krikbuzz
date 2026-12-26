import { api } from '../../services/api.js'
import { room } from '../../constants/config.js'

export const predictions = (body) => api(room + '/predictions', body)
