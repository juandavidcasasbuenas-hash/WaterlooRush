import {leaderboard,redisStore} from '../server/leaderboard.js'

export const {GET,POST}=leaderboard(redisStore(process.env))
