import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

// Athletes
export const getAthletes = (search = '') =>
  api.get('/athletes', { params: { search } }).then((r) => r.data)

export const getAthlete = (id) =>
  api.get(`/athletes/${id}`).then((r) => r.data)

export const createAthlete = (data) =>
  api.post('/athletes', data).then((r) => r.data)

// Test sessions
export const getSessions = (athleteId) =>
  api.get(`/athletes/${athleteId}/sessions`).then((r) => r.data)

export const getSession = (id) =>
  api.get(`/test-sessions/${id}`).then((r) => r.data)

export const createTestSession = (data) =>
  api.post('/test-sessions', data).then((r) => r.data)

export const updateTestSession = (id, data) =>
  api.put(`/test-sessions/${id}`, data).then((r) => r.data)

export const deleteTestSession = (id) =>
  api.delete(`/test-sessions/${id}`).then((r) => r.data)

// Heart rate
export const getHeartRates = (athleteId) =>
  api.get('/heart-rate', { params: { athlete_id: athleteId } }).then((r) => r.data)

export const getHeartRate = (id) =>
  api.get(`/heart-rate/${id}`).then((r) => r.data)

export const createHeartRate = (data) =>
  api.post('/heart-rate', data).then((r) => r.data)

// Report
export const generateReport = (users) =>
  api.post('/report/generate', { users }, { responseType: 'blob' }).then((r) => r.data)

export default api
