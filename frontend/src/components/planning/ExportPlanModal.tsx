/**
 * Export Plan Modal Component
 *
 * Features:
 * - ZIP download of plan markdown export
 * - Filename input with default slug from plan title
 * - Directory structure preview
 * - ZIP validation before download
 * - Blob URL cleanup to prevent memory leaks
 * - Error handling (corrupt ZIP, network failure, download blocked)
 * - Loading state during export
 * - Success notification with file info
 * - Mobile responsive
 */

import JSZip from 'jszip';
import { useEffect, useMemo, useState } from 'react';
import { exportPlanMarkdown } from '../../api/endpoints/plans';
import { useEpics } from '../../api/hooks/useEpics';
import { useWorkItems } from '../../api/hooks/useWorkItems';
import type { Plan } from '../../api/types';
import { toast } from '../../lib/toast';
import { announceError, announceSuccess } from '../../utils/a11y/announcements';
import { generateExportPreview } from '../../utils/export-preview';
import { slugify } from '../../utils/slugify';
import { Modal } from '../ui/Modal';
import { ProgressBar } from '../ui/ProgressBar';

export interface ExportPlanModalProps {
  plan: Plan;
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Export Plan Modal
 *
 * Exports plan as ZIP file containing markdown directory structure.
 * Uses Web Application approach with browser download API.
 */
export function ExportPlanModal({
  plan,
  isOpen,
  onClose,
}: ExportPlanModalProps): JSX.Element {
  const [filename, setFilename] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');

  // Fetch epics and work items for preview
  const { data: epics = [] } = useEpics(plan.id);
  const { data: workItems = [] } = useWorkItems(plan.id);

  // Generate default filename from plan title
  const defaultFilename = useMemo(() => {
    return `${slugify(plan.title)}.zip`;
  }, [plan.title]);

  // Set default filename when modal opens
  useEffect(() => {
    if (isOpen && !filename) {
      setFilename(defaultFilename);
    }
  }, [isOpen, defaultFilename, filename]);

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setFilename('');
      setError(null);
      setIsExporting(false);
      setProgress(0);
      setProgressLabel('');
    }
  }, [isOpen]);

  // Generate preview of directory structure
  const preview = useMemo(() => {
    return generateExportPreview(plan, epics, workItems);
  }, [plan, epics, workItems]);

  /**
   * Handle export and download
   */
  const handleExport = async () => {
    if (!filename.trim()) {
      setError('Filename is required');
      return;
    }

    setIsExporting(true);
    setError(null);
    setProgress(0);
    setProgressLabel('Generating markdown...');

    let blobUrl: string | null = null;

    try {
      setProgress(33);

      // Call API to get ZIP blob
      const blob = await exportPlanMarkdown(plan.id);

      setProgress(66);
      setProgressLabel('Creating ZIP file...');

      // Verify blob is valid ZIP
      let fileCount = 0;
      try {
        const zip = await JSZip.loadAsync(blob);
        fileCount = Object.keys(zip.files).length;

        if (fileCount === 0) {
          throw new Error('ZIP file is empty');
        }
      } catch (zipError) {
        const message =
          zipError instanceof Error ? zipError.message : 'Unknown error';
        throw new Error(`Invalid ZIP file: ${message}`);
      }

      // Create blob URL and trigger download
      blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename.endsWith('.zip') ? filename : `${filename}.zip`;

      // Try to trigger download
      try {
        setProgress(100);
        setProgressLabel('Download ready');

        document.body.appendChild(a);
        a.click();

        // Success notification
        const finalFilename = a.download;
        toast.success(
          `Exported plan as ${finalFilename} (${fileCount} ${fileCount === 1 ? 'file' : 'files'})`,
        );
        announceSuccess('Plan exported successfully');

        // Reset progress after brief delay
        setTimeout(() => {
          setProgress(0);
          setProgressLabel('');
        }, 500);

        // Close modal on success
        onClose();
      } catch (downloadError) {
        throw new Error(
          'Download blocked. Please allow downloads in your browser settings.',
        );
      } finally {
        // Cleanup anchor element
        if (a.parentNode) {
          document.body.removeChild(a);
        }
      }
    } catch (err) {
      // Handle errors
      const errorMessage = err instanceof Error ? err.message : 'Export failed';
      setError(errorMessage);
      toast.error(`Export failed: ${errorMessage}`);
      announceError(`Failed to export: ${errorMessage}`);
      setProgress(0);
      setProgressLabel('');
    } finally {
      // Cleanup blob URL to prevent memory leaks
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
      }
      setIsExporting(false);
    }
  };

  /**
   * Handle filename input change
   */
  const handleFilenameChange = (value: string) => {
    setFilename(value);
    setError(null);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Export Plan to Markdown"
      size="lg"
    >
      <div className="space-y-4">
        {/* Progress Bar */}
        {isExporting && progress > 0 && (
          <ProgressBar value={progress} label={progressLabel} size="md" />
        )}

        {/* Filename Input */}
        <div>
          <label
            htmlFor="export-filename"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Filename
          </label>
          <input
            id="export-filename"
            type="text"
            value={filename}
            onChange={(e) => handleFilenameChange(e.target.value)}
            placeholder="my-plan.zip"
            disabled={isExporting}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
            aria-describedby={error ? 'filename-error' : 'filename-description'}
            aria-invalid={Boolean(error)}
          />
          {error ? (
            <p id="filename-error" className="text-sm text-red-600 mt-1">
              {error}
            </p>
          ) : (
            <p id="filename-description" className="text-sm text-gray-500 mt-1">
              ZIP file containing markdown directory structure
            </p>
          )}
        </div>

        {/* Directory Structure Preview */}
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-2">
            Directory Structure
          </h4>
          <div className="bg-gray-50 border border-gray-200 rounded-md p-3 max-h-64 overflow-y-auto">
            <pre className="text-xs font-mono text-gray-800 whitespace-pre">
              {preview}
            </pre>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Preview of files that will be included in the ZIP
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 justify-end pt-4 border-t border-gray-200">
          <button
            type="button"
            onClick={onClose}
            disabled={isExporting}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={!filename.trim() || isExporting}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500 flex items-center gap-2"
          >
            {isExporting && (
              <svg
                className="animate-spin h-4 w-4"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <title>Loading</title>
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            )}
            {isExporting ? 'Exporting...' : 'Download ZIP'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
