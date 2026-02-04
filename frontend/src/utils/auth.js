export const getToken = () => {
	return localStorage.getItem("token");
};

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const authFetch = (url, options = {}) => {
	const token = getToken();
	const fullUrl = url.startsWith('http') ? url : `${API_URL}${url}`;
	
	return fetch(fullUrl, {
		...options,
		headers: {
			"Content-Type": "application/json",
			...(options.headers || {}),
			...(token ? { Authorization: `Bearer ${token}` } : {}),
		},
	});
};

export default getToken;
