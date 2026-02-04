import { useState } from 'react';
import { developerUpdateTask } from '../services/taskService';

export default function DeveloperUpdateModal({ task, onClose, onUpdated, showToast }) {
  const [progressPercentage, setProgressPercentage] = useState(task.progressPercentage || 0);
  const [developerUpdate, setDeveloperUpdate] = useState(task.developerUpdate || '');
  const [imageUrl, setImageUrl] = useState(task.imageUrl || '');
  const [externalLink, setExternalLink] = useState(task.externalLink || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const remainingSubmissions = 3 - (task.submissionCount || 0);
  const canSubmit = remainingSubmissions > 0;

  const handleSubmit = async (e, isFinalSubmit = true) => {
    e.preventDefault();
    setError('');

    if (!developerUpdate.trim()) {
      setError('Please provide an update description');
      return;
    }

    if (isFinalSubmit && !canSubmit) {
      setError('Maximum submission limit reached. Please contact Team Lead.');
      return;
    }

    setLoading(true);
    try {
      const taskId = task.id || task._id;
      await developerUpdateTask(taskId, {
        progressPercentage,
        developerUpdate: developerUpdate.trim(),
        imageUrl: imageUrl.trim() || null,
        externalLink: externalLink.trim() || null,
        submit: isFinalSubmit
      });
      showToast(isFinalSubmit ? 'Task submitted for verification' : 'Progress saved successfully', 'success');
      if (onUpdated) onUpdated();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update task');
      showToast(err.message || 'Failed to update task', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={(e) => { if (e.target === e.currentTarget && !loading) onClose(); }}>
      <div className="bg-zinc-800 p-6 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl font-semibold mb-4 text-white">Update Task Progress</h2>

        {!canSubmit && (
          <div className="mb-4 p-3 bg-red-900/20 border border-red-700 rounded">
            <p className="text-red-400 text-sm">Maximum submission limit (3) reached. Please contact Team Lead.</p>
          </div>
        )}

        {canSubmit && (
          <div className="mb-4 p-3 bg-blue-900/20 border border-blue-700 rounded">
            <p className="text-blue-400 text-sm">Remaining submissions: {remainingSubmissions} of 3</p>
          </div>
        )}

        {task.reworkFeedback && (
          <div className="mb-4 p-4 bg-yellow-900/20 border border-yellow-700 rounded">
            <p className="font-semibold text-yellow-400 mb-2">Rework Feedback from Team Lead</p>
            <p className="text-sm text-zinc-300 whitespace-pre-wrap">{task.reworkFeedback}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-zinc-300 mb-2">Progress Percentage</label>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min="0"
                max="100"
                value={progressPercentage}
                onChange={(e) => setProgressPercentage(Number(e.target.value))}
                className="flex-1"
                disabled={loading}
              />
              <span className="text-white font-semibold w-16 text-right">{progressPercentage}%</span>
            </div>
          </div>

          <div>
            <label className="block text-sm text-zinc-300 mb-2">Update Description *</label>
            <textarea
              value={developerUpdate}
              onChange={(e) => setDeveloperUpdate(e.target.value)}
              className="w-full bg-zinc-700 px-4 py-2 rounded text-white min-h-[120px] resize-none"
              placeholder="Describe what work was done..."
              required
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm text-zinc-300 mb-2">Image URL (optional)</label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="w-full bg-zinc-700 px-4 py-2 rounded text-white"
              placeholder="https://example.com/image.png"
              disabled={loading}
            />
            <p className="text-xs text-zinc-500 mt-1">Paste image URL or upload to image hosting service</p>
          </div>

          <div>
            <label className="block text-sm text-zinc-300 mb-2">External Link (optional)</label>
            <input
              type="url"
              value={externalLink}
              onChange={(e) => setExternalLink(e.target.value)}
              className="w-full bg-zinc-700 px-4 py-2 rounded text-white"
              placeholder="https://example.com/project"
              disabled={loading}
            />
            <p className="text-xs text-zinc-500 mt-1">Link to project, repository, or documentation</p>
          </div>

          {error && (
            <div className="p-3 bg-red-900/20 border border-red-700 rounded">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={(e) => handleSubmit(e, false)}
                disabled={loading}
                className="flex-1 bg-blue-600 px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50 font-medium text-white"
              >
                {loading ? 'Saving...' : '💾 Save Progress'}
              </button>
              <button
                type="button"
                onClick={(e) => handleSubmit(e, true)}
                disabled={loading || !canSubmit}
                className="flex-1 bg-emerald-600 px-4 py-2 rounded hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium text-white"
              >
                {loading ? 'Submitting...' : '🚀 Submit for Review'}
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="w-full bg-zinc-600 px-4 py-2 rounded hover:bg-zinc-700 font-medium text-white"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
