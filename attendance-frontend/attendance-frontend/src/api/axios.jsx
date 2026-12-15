import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8081', // Match your Spring Boot server.port
  withCredentials: true,            // Send session cookies with every request
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;