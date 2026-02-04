import React from "react";

export default function Toast({ toasts = [] }) {
	const bgColors = {
		success: "bg-emerald-600",
		info: "bg-blue-600",
		warning: "bg-yellow-600",
		error: "bg-red-600",
	};

	return (
		<div className="fixed top-5 right-5 space-y-3 z-50">
			{toasts.map((t) => (
				<div
					key={t.id}
					className={`${bgColors[t.type] || bgColors.info} text-white px-5 py-3 rounded-lg shadow-lg animate-[toastIn_0.3s_ease-out]`}
				>
					{t.message}
				</div>
			))}
		</div>
	);
}
