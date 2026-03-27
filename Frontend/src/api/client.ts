import axios from 'axios'

// In dev, use Vite proxy to avoid CORS. In prod, use env base URL.
const baseURL = import.meta.env.DEV
  ? '/api'
  : (import.meta.env.VITE_API_BASE_URL || '/api')

export const api = axios.create({
  baseURL,
  timeout: 1000 * 60 * 10, // up to 10 minutes for large files
})
