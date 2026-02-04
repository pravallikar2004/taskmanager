import { authFetch } from "./authService";

export const getTasks = async () => {
	const res = await authFetch("/api/tasks");
	const data = await res.json();
	if (!res.ok) throw new Error(data.message || "Failed to fetch tasks");
	return Array.isArray(data) ? data : [];
};

export const getDevelopers = async () => {
	const res = await authFetch("/api/developers");
	const data = await res.json();
	if (!res.ok) throw new Error(data.message || "Failed to fetch developers");
	return Array.isArray(data) ? data : [];
};

export const createTask = async (payload) => {
	const res = await authFetch("/api/tasks", { method: "POST", body: JSON.stringify(payload) });
	const data = await res.json();
	if (!res.ok) throw new Error(data.message || "Create failed");
	return data;
};

export const updateTask = async (id, payload) => {
	const res = await authFetch(`/api/tasks/${id}`, { method: "PUT", body: JSON.stringify(payload) });
	const data = await res.json();
	if (!res.ok) throw new Error(data.message || "Update failed");
	return data;
};

export const deleteTask = async (id) => {
	const res = await authFetch(`/api/tasks/${id}`, { method: "DELETE" });
	const data = await res.json();
	if (!res.ok) throw new Error(data.message || "Delete failed");
	return data;
};

export const updateStatus = async (id, status) => {
	const res = await authFetch(`/api/tasks/${id}/status`, { method: "PUT", body: JSON.stringify({ status }) });
	const data = await res.json();
	if (!res.ok) throw new Error(data.message || "Status update failed");
	return data;
};

export const developerUpdateTask = async (id, payload) => {
	const res = await authFetch(`/api/tasks/${id}/developer-update`, {
		method: "PUT",
		body: JSON.stringify(payload),
	});
	const data = await res.json();
	if (!res.ok) throw new Error(data.message || "Developer update failed");
	return data;
};

export const verifyTask = async (id, payload) => {
	const res = await authFetch(`/api/tasks/${id}/verify`, {
		method: "PUT",
		body: JSON.stringify(payload),
	});
	const data = await res.json();
	if (!res.ok) throw new Error(data.message || "Verification failed");
	return data;
};

export const markAttendance = async (status) => {
	const res = await authFetch("/api/attendance", { method: "POST", body: JSON.stringify({ status }) });
	const data = await res.json();
	if (!res.ok) throw new Error(data.message || "Attendance failed");
	return data;
};

export const getMyAttendance = async () => {
	const res = await authFetch("/api/my-attendance");
	const data = await res.json();
	if (!res.ok) throw new Error(data.message || "Failed to fetch attendance");
	return data;
};

export const getTaskById = async (id) => {
	const res = await authFetch(`/api/tasks/${id}`);
	const data = await res.json();
	if (!res.ok) throw new Error(data.message || "Failed to fetch task");
	return data;
};
