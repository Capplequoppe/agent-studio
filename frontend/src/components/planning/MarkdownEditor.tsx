import { useMemo, useState } from 'react';
import { MarkdownRenderer } from '../MarkdownRenderer';

export interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
  label?: string;
  placeholder?: string;
  required?: boolean;
  rows?: number;
}

type TabMode = 'edit' | 'preview';

/**
 * Markdown Editor Component
 *
 * Features:
 * - Edit and Preview tabs
 * - Live preview using MarkdownRenderer (XSS protection)
 * - Character count
 * - Formatting hints
 * - Mobile responsive
 *
 * Follows SOLID principles:
 * - SRP: Only handles markdown editing and preview
 * - OCP: Easy to extend with toolbar/formatting buttons
 * - DIP: Depends on MarkdownRenderer abstraction
 */
export function MarkdownEditor({
  value,
  onChange,
  disabled = false,
  error,
  label = 'Body',
  placeholder = 'Enter markdown content...',
  required = false,
  rows = 10,
}: MarkdownEditorProps) {
  const [activeTab, setActiveTab] = useState<TabMode>('edit');

  // Memoize character count
  const characterCount = useMemo(() => value.length, [value]);

  return (
    <div>
      <label
        htmlFor="markdown-editor"
        className="block text-sm font-medium text-gray-700 mb-1"
      >
        {label}{' '}
        {required && (
          <span className="text-red-600" aria-label="required">
            *
          </span>
        )}
      </label>

      {/* Tab Navigation */}
      <div className="flex items-center gap-2 mb-2 border-b border-gray-200">
        <button
          type="button"
          onClick={() => setActiveTab('edit')}
          disabled={disabled}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'edit'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-gray-800'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
          aria-label="Edit tab"
          aria-current={activeTab === 'edit' ? 'page' : undefined}
        >
          Edit
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('preview')}
          disabled={disabled}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'preview'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-gray-800'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
          aria-label="Preview tab"
          aria-current={activeTab === 'preview' ? 'page' : undefined}
        >
          Preview
        </button>
      </div>

      {/* Editor Content */}
      {activeTab === 'edit' ? (
        <div>
          <textarea
            id="markdown-editor"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            rows={rows}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 resize-y font-mono text-sm ${
              error
                ? 'border-red-500 focus:ring-red-500'
                : 'border-gray-300 focus:ring-blue-500'
            } disabled:bg-gray-100 disabled:cursor-not-allowed`}
            placeholder={placeholder}
            aria-invalid={!!error}
            aria-describedby={
              error
                ? 'markdown-error markdown-count markdown-help'
                : 'markdown-count markdown-help'
            }
            aria-required={required}
          />
        </div>
      ) : (
        <section
          className="min-h-[200px] px-3 py-2 border border-gray-300 rounded-md bg-gray-50 overflow-auto"
          aria-label="Markdown preview"
        >
          {value.trim() ? (
            <MarkdownRenderer
              content={value}
              className="prose prose-sm max-w-none"
            />
          ) : (
            <p className="text-gray-500 italic">No content to preview</p>
          )}
        </section>
      )}

      {/* Character Count */}
      <div
        id="markdown-count"
        className="flex items-center justify-between mt-1"
        aria-live="polite"
        aria-atomic="true"
      >
        <span className="text-xs text-gray-500">
          {characterCount} character{characterCount !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Formatting Help */}
      <div id="markdown-help" className="mt-1">
        <details className="text-xs text-gray-500">
          <summary className="cursor-pointer hover:text-gray-700">
            Markdown formatting help
          </summary>
          <div className="mt-2 p-2 bg-gray-50 border border-gray-200 rounded space-y-1">
            <p>
              <code>**bold**</code> - <strong>bold text</strong>
            </p>
            <p>
              <code>*italic*</code> - <em>italic text</em>
            </p>
            <p>
              <code>`code`</code> - <code>inline code</code>
            </p>
            <p>
              <code>```code block```</code> - code block
            </p>
            <p>
              <code>[link](url)</code> - hyperlink
            </p>
            <p>
              <code># Heading</code> - heading (use ##, ### for smaller)
            </p>
            <p>
              <code>- item</code> - unordered list
            </p>
            <p>
              <code>1. item</code> - ordered list
            </p>
          </div>
        </details>
      </div>

      {/* Error Message */}
      {error && (
        <div
          id="markdown-error"
          role="alert"
          className="mt-1 text-sm text-red-600"
        >
          {error}
        </div>
      )}
    </div>
  );
}
