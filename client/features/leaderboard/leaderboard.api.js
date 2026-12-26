import { api } from '../../services/api.js'
import { room } from '../../constants/config.js'
export const getLeaderboard = () => api(room + '/leaderboard')
