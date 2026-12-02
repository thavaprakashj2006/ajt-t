import axios from 'axios';
// Local dev: talk to the server on port 5000. Production build: same site (/api and /uploads),
// which Netlify forwards to the backend (see public/_redirects), so login cookies stay first-party.
const dev=import.meta.env.DEV;
const API=import.meta.env.VITE_API_URL??(dev?'http://localhost:5000/api':'/api');
const SERVER=import.meta.env.VITE_SERVER_URL??(dev?'http://localhost:5000':'');
const api=axios.create({baseURL:API,withCredentials:true});
export default api;
export const mediaUrl=(url)=>/^(https?:|blob:|data:)/.test(url||'')?url:`${SERVER}${url||''}`;
