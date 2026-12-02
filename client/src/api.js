import axios from 'axios';
import { AUTH_TOKEN_KEY } from './authStorage.js';

const baseURL = (
  import.meta.env.VITE_API_URL || 'http://localhost:3000'
).replace(/\/+$/, '');

export const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = window.localStorage.getItem(AUTH_TOKEN_KEY);
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

export function getErrorMessage(error) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (Array.isArray(message)) {
      return message.join(' ');
    }
    if (typeof message === 'string') {
      return message;
    }
    if (!error.response) {
      return `No response from the API at ${baseURL}. Check that the NestJS server is running, VITE_API_URL is correct, and CORS permits this client origin.`;
    }
  }

  return 'Something went wrong while communicating with the API. Please try again.';
}
