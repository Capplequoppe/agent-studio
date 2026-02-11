/**
 * Import Plan Modal Component
 *
 * Features:
 * - ZIP file upload for markdown imports
 * - 2-step process: Load Preview → Import
 * - Preview shows plan title, description, epic count, work item count
 * - ZIP validation (size limit, format, structure)
 * - Error handling (corrupt ZIP, missing README, invalid structure, file size)
 * - Success notification with navigation to new plan
 * - Mobile responsive
 */

import { useMutation } from '@tanstack/react-query';
import JSZip from 'jszip';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { importPlanMarkdown } from '../../api/endpoints/plans';
import type { Plan } from '../../api/types';
import { toast } from '../../lib/toast';
import { announceError, announceSuccess } from '../../utils/a11y/announcements';
import { Modal } from '../ui/Modal';
import { ProgressBar } from '../ui/ProgressBar';

export interface ImportPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface ImportPreview {
  title: string;
  description: string;
  epics: Array<{
    title: string;
    workItemCount: number;
  }>;
  totalWorkItems: number;
  warnings: string[];
}

/**
 * Import Plan Modal
 *
 * Imports plan from ZIP file containing markdown directory structure.
 * Uses Web Application approach with browser FileReader API and JSZip.
 */
export function ImportPlanModal({
  isOpen,
  onClose,
}: ImportPlanModalProps): JSX.Element {
  const navigate = useNavigate();
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');

  /**
   * Handle file input change
   */
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setZipFile(file);
      setPreview(null);
      setLoadError(null);
    }
  };

  /**
   * Parse ZIP file and generate preview
   */
  const loadPreview = useMutation({
    mutationFn: async (file: File): Promise<ImportPreview> => {
      // Stage 1: Reading file (0-25%)
      setProgress(0);
      setProgressLabel('Reading file...');

      // Validate file size (10MB limit)
      const MAX_SIZE = 10 * 1024 * 1024;
      if (file.size > MAX_SIZE) {
        const sizeMB = Math.round(file.size / 1024 / 1024);
        throw new Error(`File size exceeds 10MB limit (${sizeMB}MB)`);
      }

      setProgress(25);

      // Stage 2: Parsing ZIP (25-50%)
      setProgressLabel('Parsing ZIP file...');

      // Validate ZIP format
      let zip: JSZip;
      try {
        const arrayBuffer = await file.arrayBuffer();
        zip = await JSZip.loadAsync(arrayBuffer);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Unknown error';
        throw new Error(`Invalid or corrupt ZIP file: ${message}`);
      }

      setProgress(50);

      // Validate structure
      const files = Object.keys(zip.files);
      if (files.length === 0) {
        throw new Error('ZIP file is empty');
      }

      // Find README.md (case-insensitive)
      const readmeFiles = Object.keys(zip.files).filter((f) =>
        /README\.md$/i.test(f),
      );
      if (readmeFiles.length === 0) {
        throw new Error('Invalid structure: README.md not found in ZIP');
      }

      const readmeFilePath = readmeFiles[0];
      if (!readmeFilePath) {
        throw new Error('Invalid structure: README.md not found in ZIP');
      }

      const readmeFile = zip.file(readmeFilePath);
      if (!readmeFile) {
        throw new Error('Invalid structure: README.md not found in ZIP');
      }

      // Parse preview from ZIP contents
      const readmeContent = await readmeFile.async('text');
      const titleMatch = readmeContent.match(/^#\s+(.+)$/m);
      const descriptionMatch = readmeContent.match(
        /^##\s+Overview\s*\n\n(.+?)(\n\n|$)/ms,
      );

      if (!titleMatch) {
        throw new Error('Parsing error: Plan title not found in README.md');
      }

      // Parse epics from phase directories
      const phaseFiles = Object.keys(zip.files).filter((f) =>
        /phase-\d+-/i.test(f),
      );
      const phaseDirs = [...new Set(phaseFiles.map((f) => f.split('/')[0]))];

      const epics = await Promise.all(
        phaseDirs.map(async (phaseDirRaw) => {
          const phaseDir = phaseDirRaw ?? '';
          if (!phaseDir) {
            return {
              title: 'Unknown Phase',
              workItemCount: 0,
            };
          }

          // Find README.md in phase directory (case-insensitive)
          const phaseReadmeKey = Object.keys(zip.files).find(
            (f) =>
              f.startsWith(`${phaseDir}/`) &&
              /README\.md$/i.test(f) &&
              f.split('/').length === 2,
          );

          let title = phaseDir
            .replace(/^phase-\d+-/i, '')
            .replace(/-/g, ' ')
            .replace(/\b\w/g, (char) => char.toUpperCase());

          if (phaseReadmeKey) {
            const phaseReadmeFile = zip.file(phaseReadmeKey);
            if (phaseReadmeFile) {
              const content = await phaseReadmeFile.async('text');
              const match = content.match(/^#\s+(.+)$/m);
              if (match?.[1]) {
                title = match[1];
              }
            }
          }

          // Count work item files in this phase
          const workItemFiles = Object.keys(zip.files).filter((f) => {
            const parts = f.split('/');
            return (
              parts[0] === phaseDir &&
              parts.length === 2 &&
              /^\d+-.*\.md$/i.test(parts[1] ?? '') &&
              !/README\.md$/i.test(parts[1] ?? '')
            );
          });

          return {
            title,
            workItemCount: workItemFiles.length,
          };
        }),
      );

      const totalWorkItems = epics.reduce(
        (sum, epic) => sum + epic.workItemCount,
        0,
      );

      return {
        title: titleMatch[1] ?? 'Untitled Plan',
        description: descriptionMatch?.[1] ?? '',
        epics,
        totalWorkItems,
        warnings: [],
      };
    },
    onSuccess: (data) => {
      setPreview(data);
      setLoadError(null);
      setProgress(0);
      setProgressLabel('');
    },
    onError: (error: Error) => {
      setPreview(null);
      setLoadError(error.message);
      setProgress(0);
      setProgressLabel('');
    },
  });

  /**
   * Import plan from ZIP file
   */
  const importPlan = useMutation({
    mutationFn: async (file: File): Promise<Plan> => {
      // Stage 3: Importing plan (50-100%)
      setProgress(50);
      setProgressLabel('Importing plan...');

      const result = await importPlanMarkdown(file);

      setProgress(75);
      setProgressLabel('Finalizing...');

      return result;
    },
    onSuccess: (newPlan: Plan) => {
      setProgress(100);
      toast.success(`Plan imported: ${newPlan.title}`);
      announceSuccess('Plan imported successfully');

      // Reset progress after brief delay
      setTimeout(() => {
        setProgress(0);
        setProgressLabel('');
      }, 500);

      onClose();
      // Navigate to new plan detail page
      navigate(`/plans/${newPlan.id}`);
    },
    onError: (error: Error) => {
      toast.error(`Import failed: ${error.message}`);
      announceError(`Failed to import plan: ${error.message}`);
      setProgress(0);
      setProgressLabel('');
    },
  });

  /**
   * Handle Load Preview button click
   */
  const handleLoadPreview = () => {
    if (!zipFile) {
      setLoadError('Please select a ZIP file');
      return;
    }
    loadPreview.mutate(zipFile);
  };

  /**
   * Handle Import button click
   */
  const handleImport = () => {
    if (!zipFile) {
      toast.error('Please select a ZIP file');
      return;
    }
    importPlan.mutate(zipFile);
  };

  /**
   * Reset state when modal closes
   */
  useEffect(() => {
    if (!isOpen) {
      setZipFile(null);
      setPreview(null);
      setLoadError(null);
      setProgress(0);
      setProgressLabel('');
    }
  }, [isOpen]);

  const handleClose = () => {
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Import Plan from Markdown"
      size="lg"
    >
      <div className="space-y-4">
        {/* Progress Bar */}
        {(loadPreview.isPending || importPlan.isPending) && progress > 0 && (
          <ProgressBar value={progress} label={progressLabel} size="md" />
        )}

        {/* File Input */}
        <div>
          <label
            htmlFor="import-file"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Markdown ZIP File
          </label>
          <input
            id="import-file"
            type="file"
            accept=".zip"
            onChange={handleFileChange}
            disabled={loadPreview.isPending || importPlan.isPending}
            className="block w-full text-sm text-gray-900 border border-gray-300 rounded-md cursor-pointer bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed file:mr-4 file:py-2 file:px-4 file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            aria-describedby={loadError ? 'file-error' : 'file-description'}
            aria-invalid={Boolean(loadError)}
          />
          {loadError ? (
            <p id="file-error" className="text-sm text-red-600 mt-1">
              {loadError}
            </p>
          ) : (
            <p id="file-description" className="text-sm text-gray-500 mt-1">
              Upload a ZIP file containing markdown directory structure (max
              10MB)
            </p>
          )}
        </div>

        {/* Load Preview Button */}
        <button
          type="button"
          onClick={handleLoadPreview}
          disabled={!zipFile || loadPreview.isPending || importPlan.isPending}
          className="w-full px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500 flex items-center justify-center gap-2"
        >
          {loadPreview.isPending && (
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
          {loadPreview.isPending ? 'Loading Preview...' : 'Load Preview'}
        </button>

        {/* Preview Section */}
        {preview && (
          <div className="bg-gray-50 border border-gray-200 rounded-md p-4 space-y-3">
            <div>
              <h4 className="text-base font-semibold text-gray-900">
                {preview.title}
              </h4>
              {preview.description && (
                <p className="text-sm text-gray-600 mt-1">
                  {preview.description}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium text-gray-700">Epics:</span>
                <span className="ml-2 text-gray-900">
                  {preview.epics.length}
                </span>
              </div>
              <div>
                <span className="font-medium text-gray-700">Work Items:</span>
                <span className="ml-2 text-gray-900">
                  {preview.totalWorkItems}
                </span>
              </div>
            </div>

            {preview.epics.length > 0 && (
              <div>
                <h5 className="text-sm font-medium text-gray-700 mb-2">
                  Epics
                </h5>
                <ul className="text-sm space-y-1 max-h-40 overflow-y-auto">
                  {preview.epics.map((epic, index) => (
                    <li key={`epic-${index}`} className="text-gray-700">
                      {epic.title} ({epic.workItemCount} work{' '}
                      {epic.workItemCount === 1 ? 'item' : 'items'})
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {preview.warnings.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
                <h5 className="text-sm font-medium text-yellow-800 mb-1">
                  Warnings
                </h5>
                <ul className="text-sm text-yellow-700 space-y-1">
                  {preview.warnings.map((warning, index) => (
                    <li key={`warning-${index}`}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}

            <p className="text-xs text-gray-500 bg-blue-50 border border-blue-200 rounded px-3 py-2">
              Note: Dependencies are not imported and must be added manually
              after import.
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2 justify-end pt-4 border-t border-gray-200">
          <button
            type="button"
            onClick={handleClose}
            disabled={loadPreview.isPending || importPlan.isPending}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleImport}
            disabled={!preview || loadPreview.isPending || importPlan.isPending}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500 flex items-center gap-2"
          >
            {importPlan.isPending && (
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
            {importPlan.isPending ? 'Importing...' : 'Import'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
