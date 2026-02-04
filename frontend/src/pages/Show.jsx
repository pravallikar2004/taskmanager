
import React from "react";
import { useLocation, useNavigate } from "react-router-dom";

const Show = () => {
  const navigate = useNavigate();

  
  const location = useLocation();
  const { filename, filedata } = location.state || {
    filename: "No file selected",
    filedata: "",
  };

  return (
    <div className="min-h-screen bg-zinc-900 text-white p-10">
      <div className="max-w-2xl mx-auto">
        <button
          onClick={() => navigate("/home")}
          className="mb-6 inline-block px-4 py-2 bg-emerald-600 rounded-md hover:bg-emerald-700"
        >
          ← Back to Tasks
        </button>

        <h1 className="text-3xl font-bold mb-6">{filename}</h1>

        <div className="bg-zinc-800 p-8 rounded-lg">
          <pre className="whitespace-pre-wrap">{filedata}</pre>
        </div>
      </div>
    </div>
  );
};

export default Show;
