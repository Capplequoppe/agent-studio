# Task 7.4: Markdown Export (REVISED)

## Description

Implement markdown export functionality that converts a plan into a structured markdown directory format matching the execution plan template. Implementation varies based on deployment target decision from Phase 0 Task 00.

**IMPORTANT:** This task has two implementations:
1. **Web Application:** Use ZIP download (browser `a.download` API with JSZip)
2. **Desktop Application:** Use filesystem write (Electron fs API)

The implementation approach depends on the architectural decision made in Phase 0 Task 00.

## Acceptance Criteria

**Common (Both Web and Desktop):**
- [ ] Create `ExportPlanModal.tsx` component
- [ ] "Export to Markdown" button in plan detail toolbar
- [ ] Modal displays export form with filename input
- [ ] Default filename: `[plan-name-slugified].zip` (web) or `execution-plans/[plan-name]` (desktop)
- [ ] Preview shows directory structure to be created:
  - README.md with plan overview
  - Phase directories (phase-01-*, phase-02-*, etc.)
  - Work item files per phase (01-*.md, 02-*.md, etc.)
  - Dependency graph section if dependencies exist
- [ ] Progress indicator during export
- [ ] Success notification
- [ ] Mobile responsive modal
- [ ] No TypeScript errors (`pnpm typecheck`)

**Web Application Specific:**
- [ ] Export button calls `GET /api/plans/:id/export-zip`
- [ ] Downloads ZIP file via browser `a.download` API
- [ ] Blob URL cleanup after download
- [ ] Error handling:
  - Corrupt ZIP response
  - Network failure during download
  - Browser download blocked (show instructions)

**Desktop Application Specific:**
- [ ] Path input field with browse button
- [ ] Path validation (backend-only, NOT client-side):
  - Must be within project root
  - Cannot contain `..` (path traversal)
  - Cannot target sensitive directories (.git, node_modules, etc.)
- [ ] Export button calls `POST /api/plans/:id/export` with path
- [ ] Error handling:
  - Path already exists (offer to overwrite)
  - Permission denied
  - Invalid path (validated by backend)
- [ ] "Open in File Manager" button after success

## How It Contributes to the Overall Execution Plan

Markdown export enables version control integration, code reviews, and sharing plans as documentation. It bridges the UI with the filesystem-based execution plan format used throughout the project.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Export transforms plan aggregate to markdown representation
- **Clean Architecture**:
  - Component handles UI (presentation)
  - Export service handles transformation (application)
  - Filesystem access in infrastructure layer
- **Clean Code**:
  - Clear path validation with descriptive error messages
  - Extract slugification to utility function
  - Single responsibility per export step
- **SOLID**:
  - **SRP**: Component handles export UI, service handles file generation
  - **OCP**: Easy to add export formats without changing UI
  - **DIP**: Component depends on export service interface

## Test Cases

```typescript
// Manual testing workflow
// 1. Navigate to /plans/:id
// 2. Click "Export to Markdown" button in toolbar
// 3. Modal opens with export form
// 4. Path input shows default: "execution-plans/my-plan"
// 5. Preview shows directory structure:
//    - README.md
//    - phase-01-foundation/
//      - 01-setup.md
//      - 02-config.md
//      - README.md
//    - phase-02-implementation/
//      - 01-api.md
//      - README.md
// 6. Path validation: enter "../../../etc/passwd"
// 7. Error: "Invalid path: Cannot use parent directory references"
// 8. Path validation: enter "/tmp/plans"
// 9. Error: "Invalid path: Must be within project root"
// 10. Path validation: enter "execution-plans/test-export"
// 11. Validation passes (green checkmark)
// 12. Click "Export" button
// 13. Progress indicator: "Exporting plan..." (0%)
// 14. Progress: "Writing README.md..." (20%)
// 15. Progress: "Writing phase files..." (60%)
// 16. Progress: "Complete" (100%)
// 17. Success notification: "Exported to execution-plans/test-export (15 files)"
// 18. "Open in File Manager" button appears
// 19. Click button - file manager opens to path
// 20. Verify files created:
//     - README.md contains plan title, description, phases
//     - Phase directories match plan structure
//     - Work item files contain title, description, acceptance criteria
//     - Dependency graph section if dependencies exist

// Overwrite existing path
// 21. Click "Export to Markdown" again
// 22. Enter same path: "execution-plans/test-export"
// 23. Click "Export"
// 24. Warning modal: "Path already exists. Overwrite?"
// 25. Click "Cancel" - export cancelled
// 26. Click "Export" again
// 27. Click "Overwrite" - export proceeds
// 28. Success notification

// Error handling
// 29. Remove write permissions on execution-plans directory
// 30. Try to export
// 31. Error notification: "Export failed: Permission denied"
// 32. Modal remains open for retry
// 33. Restore permissions
// 34. Retry - succeeds
```

## Implementation Decision Matrix

Based on Phase 0 Task 00 deployment target decision:

| Deployment Target | Implementation | API Endpoint | Download Mechanism |
|-------------------|----------------|--------------|-------------------|
| Web Application | ZIP download | `GET /api/plans/:id/export-zip` | Browser `a.download` with Blob |
| Desktop Application | Filesystem write | `POST /api/plans/:id/export` | Electron fs.writeFileSync |

## Additional Notes

### Web Application Implementation (ZIP Download)

```tsx
import JSZip from 'jszip';

function ExportPlanModal({ planId, isOpen, onClose }: Props) {
  const [filename, setFilename] = useState('');

  const { data: plan } = useQuery({
    queryKey: ['plans', planId],
    queryFn: () => api.getPlan(planId),
  });

  const defaultFilename = useMemo(() => {
    if (!plan) return '';
    return `${slugify(plan.title)}.zip`;
  }, [plan]);

  useEffect(() => {
    if (defaultFilename && !filename) {
      setFilename(defaultFilename);
    }
  }, [defaultFilename, filename]);

  const exportMutation = useMutation({
    mutationFn: async () => {
      // GET /api/plans/:id/export-zip returns ZIP blob
      const response = await fetch(`/api/plans/${planId}/export-zip`);

      if (!response.ok) {
        throw new Error(`Export failed: ${response.statusText}`);
      }

      const blob = await response.blob();

      // Verify blob is valid ZIP
      try {
        const zip = await JSZip.loadAsync(blob);
        const fileCount = Object.keys(zip.files).length;

        if (fileCount === 0) {
          throw new Error('ZIP file is empty');
        }
      } catch (error) {
        throw new Error(`Invalid ZIP file: ${error.message}`);
      }

      return blob;
    },
    onSuccess: blob => {
      // Trigger browser download
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || 'plan-export.zip';
      document.body.appendChild(a);
      a.click();

      // Cleanup
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success(`Exported plan as ${filename}`);
      onClose();
    },
    onError: (error: Error) => {
      toast.error(`Export failed: ${error.message}`);
    },
  });

  const preview = useMemo(() => {
    if (!plan) return null;
    return generateExportPreview(plan);
  }, [plan]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Export Plan to Markdown">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">
            Filename
          </label>
          <input
            type="text"
            value={filename}
            onChange={e => setFilename(e.target.value)}
            placeholder="my-plan.zip"
            className="w-full"
          />
          <p className="text-sm text-gray-500 mt-1">
            ZIP file containing markdown directory structure
          </p>
        </div>

        <div>
          <h4 className="text-sm font-medium mb-2">Directory Structure</h4>
          <div className="bg-gray-50 rounded p-3 max-h-48 overflow-y-auto">
            <pre className="text-xs">{preview}</pre>
          </div>
        </div>

        <div className="flex gap-2 justify-end">
          <button onClick={onClose}>Cancel</button>
          <button
            onClick={() => exportMutation.mutate()}
            disabled={!filename || exportMutation.isPending}
            className="bg-blue-600 text-white"
          >
            {exportMutation.isPending ? 'Exporting...' : 'Download ZIP'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function generateExportPreview(plan: Plan): string {
  const tree: string[] = [];
  tree.push(`${slugify(plan.title)}/`);
  tree.push(`  README.md`);

  plan.epics.forEach((epic, index) => {
    const phaseDir = `phase-${String(index + 1).padStart(2, '0')}-${slugify(epic.title)}`;
    tree.push(`  ${phaseDir}/`);

    const workItems = plan.workItems.filter(wi => wi.epicRef === epic.id);
    workItems.forEach((wi, wiIndex) => {
      const fileName = `${String(wiIndex + 1).padStart(2, '0')}-${slugify(wi.title)}.md`;
      tree.push(`    ${fileName}`);
    });

    tree.push(`    README.md`);
  });

  return tree.join('\n');
}
```

**Backend API (Web):**
```typescript
// GET /api/plans/:id/export-zip
// Returns: application/zip blob
@Get(':id/export-zip')
async exportPlanAsZip(@Param('id') id: string): Promise<StreamableFile> {
  const plan = await this.planService.findById(id);

  if (!plan) {
    throw new NotFoundException(`Plan ${id} not found`);
  }

  // Generate markdown files in memory
  const files = await this.markdownExporter.generateFiles(plan);

  // Create ZIP in memory using archiver or jszip
  const zip = new JSZip();

  for (const [path, content] of Object.entries(files)) {
    zip.file(path, content);
  }

  const buffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 }
  });

  return new StreamableFile(buffer, {
    type: 'application/zip',
    disposition: `attachment; filename="${slugify(plan.title)}.zip"`,
  });
}
```

**Error Handling:**
```typescript
// Handle corrupt ZIP response
try {
  const zip = await JSZip.loadAsync(blob);
  if (Object.keys(zip.files).length === 0) {
    throw new Error('ZIP file is empty');
  }
} catch (error) {
  toast.error(`Invalid ZIP file received: ${error.message}`);
  return;
}

// Handle browser blocking download
const a = document.createElement('a');
a.href = url;
a.download = filename;

try {
  document.body.appendChild(a);
  a.click();
} catch (error) {
  toast.error(
    'Download blocked. Please allow downloads in your browser settings.'
  );
} finally {
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
```

**Dependencies (Web):**
```json
{
  "dependencies": {
    "jszip": "^3.10.1"
  },
  "devDependencies": {
    "@types/jszip": "^3.4.1"
  }
}
```

### Desktop Application Implementation (Filesystem Write)

- Implementation structure (Desktop):
  ```tsx
  function ExportPlanModal({ planId, isOpen, onClose }: Props) {
    const [exportPath, setExportPath] = useState('');
    const [validationError, setValidationError] = useState<string | null>(null);

    const { data: plan } = useQuery({
      queryKey: ['plans', planId],
      queryFn: () => api.getPlan(planId),
    });

    const defaultPath = useMemo(() => {
      if (!plan) return '';
      return `execution-plans/${slugify(plan.title)}`;
    }, [plan]);

    useEffect(() => {
      if (defaultPath && !exportPath) {
        setExportPath(defaultPath);
      }
    }, [defaultPath, exportPath]);

    const exportMutation = useMutation({
      mutationFn: (path: string) => api.exportPlan(planId, path),
      onSuccess: result => {
        toast.success(
          `Exported to ${result.path} (${result.fileCount} files)`
        );
        onClose();
      },
      onError: (error: ApiError) => {
        if (error.status === 409) {
          // Path exists
          confirmOverwrite();
        } else {
          toast.error(`Export failed: ${error.message}`);
        }
      },
    });

    const handlePathChange = (path: string) => {
      setExportPath(path);
      const error = validateExportPath(path);
      setValidationError(error);
    };

    const handleExport = () => {
      if (validationError) {
        toast.error(validationError);
        return;
      }
      exportMutation.mutate(exportPath);
    };

    const preview = useMemo(() => {
      if (!plan) return null;
      return generateExportPreview(plan, exportPath);
    }, [plan, exportPath]);

    return (
      <Modal isOpen={isOpen} onClose={onClose} title="Export Plan to Markdown">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              Export Path
            </label>
            <input
              type="text"
              value={exportPath}
              onChange={e => handlePathChange(e.target.value)}
              placeholder="execution-plans/my-plan"
              className="w-full"
            />
            {validationError && (
              <p className="text-sm text-red-600 mt-1">
                ✗ {validationError}
              </p>
            )}
            {!validationError && exportPath && (
              <p className="text-sm text-green-600 mt-1">
                ✓ Valid path
              </p>
            )}
          </div>

          <div>
            <h4 className="text-sm font-medium mb-2">Preview</h4>
            <div className="bg-gray-50 rounded p-3 max-h-48 overflow-y-auto">
              <pre className="text-xs">{preview}</pre>
            </div>
          </div>

          <div className="flex gap-2 justify-end">
            <button onClick={onClose}>Cancel</button>
            <button
              onClick={handleExport}
              disabled={!!validationError || exportMutation.isPending}
              className="bg-blue-600 text-white"
            >
              {exportMutation.isPending ? 'Exporting...' : 'Export'}
            </button>
          </div>
        </div>
      </Modal>
    );
  }

  function validateExportPath(path: string): string | null {
    if (!path.trim()) {
      return 'Path is required';
    }

    if (path.includes('..')) {
      return 'Cannot use parent directory references';
    }

    if (path.startsWith('/')) {
      return 'Must be a relative path';
    }

    const sensitivePatterns = [
      /^\.git\//,
      /^node_modules\//,
      /^\.env/,
      /^package\.json$/,
    ];

    if (sensitivePatterns.some(pattern => pattern.test(path))) {
      return 'Cannot export to sensitive directory';
    }

    return null;
  }

  function slugify(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function generateExportPreview(plan: Plan, basePath: string): string {
    const tree: string[] = [];
    tree.push(`${basePath}/`);
    tree.push(`  README.md`);

    plan.epics.forEach((epic, index) => {
      const phaseDir = `phase-${String(index + 1).padStart(2, '0')}-${slugify(epic.title)}`;
      tree.push(`  ${phaseDir}/`);

      const workItems = plan.workItems.filter(wi => wi.epicRef === epic.id);
      workItems.forEach((wi, wiIndex) => {
        const fileName = `${String(wiIndex + 1).padStart(2, '0')}-${slugify(wi.title)}.md`;
        tree.push(`    ${fileName}`);
      });

      tree.push(`    README.md`);
    });

    return tree.join('\n');
  }
  ```

```tsx
import { dialog } from '@electron/remote'; // Electron API

function ExportPlanModal({ planId, isOpen, onClose }: Props) {
  const [exportPath, setExportPath] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const { data: plan } = useQuery({
    queryKey: ['plans', planId],
    queryFn: () => api.getPlan(planId),
  });

  const defaultPath = useMemo(() => {
    if (!plan) return '';
    return `execution-plans/${slugify(plan.title)}`;
  }, [plan]);

  useEffect(() => {
    if (defaultPath && !exportPath) {
      setExportPath(defaultPath);
    }
  }, [defaultPath, exportPath]);

  const handleBrowse = async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory', 'createDirectory'],
      defaultPath: exportPath,
    });

    if (!result.canceled && result.filePaths[0]) {
      setExportPath(result.filePaths[0]);
    }
  };

  const exportMutation = useMutation({
    mutationFn: (path: string) => api.exportPlan(planId, path),
    onSuccess: result => {
      toast.success(
        `Exported to ${result.path} (${result.fileCount} files)`
      );
      onClose();
    },
    onError: (error: ApiError) => {
      if (error.status === 409) {
        confirmOverwrite();
      } else if (error.status === 400) {
        // Backend path validation failed
        setValidationError(error.message);
      } else {
        toast.error(`Export failed: ${error.message}`);
      }
    },
  });

  const handleExport = () => {
    // NOTE: Path validation is performed by BACKEND, not client
    // Client-side validation was removed per security review finding C-10
    if (!exportPath.trim()) {
      toast.error('Path is required');
      return;
    }
    exportMutation.mutate(exportPath);
  };

  const preview = useMemo(() => {
    if (!plan) return null;
    return generateExportPreview(plan, exportPath);
  }, [plan, exportPath]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Export Plan to Markdown">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">
            Export Path
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={exportPath}
              onChange={e => setExportPath(e.target.value)}
              placeholder="execution-plans/my-plan"
              className="flex-1"
            />
            <button onClick={handleBrowse} className="px-3">
              Browse
            </button>
          </div>
          {validationError && (
            <p className="text-sm text-red-600 mt-1">
              ✗ {validationError}
            </p>
          )}
          <p className="text-sm text-gray-500 mt-1">
            Path validation is performed by the backend
          </p>
        </div>

        <div>
          <h4 className="text-sm font-medium mb-2">Preview</h4>
          <div className="bg-gray-50 rounded p-3 max-h-48 overflow-y-auto">
            <pre className="text-xs">{preview}</pre>
          </div>
        </div>

        <div className="flex gap-2 justify-end">
          <button onClick={onClose}>Cancel</button>
          <button
            onClick={handleExport}
            disabled={exportMutation.isPending}
            className="bg-blue-600 text-white"
          >
            {exportMutation.isPending ? 'Exporting...' : 'Export'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function generateExportPreview(plan: Plan, basePath: string): string {
  const tree: string[] = [];
  tree.push(`${basePath}/`);
  tree.push(`  README.md`);

  plan.epics.forEach((epic, index) => {
    const phaseDir = `phase-${String(index + 1).padStart(2, '0')}-${slugify(epic.title)}`;
    tree.push(`  ${phaseDir}/`);

    const workItems = plan.workItems.filter(wi => wi.epicRef === epic.id);
    workItems.forEach((wi, wiIndex) => {
      const fileName = `${String(wiIndex + 1).padStart(2, '0')}-${slugify(wi.title)}.md`;
      tree.push(`    ${fileName}`);
    });

    tree.push(`    README.md`);
  });

  return tree.join('\n');
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
```

**Backend API (Desktop):**
```typescript
// POST /api/plans/:id/export
interface ExportPlanRequest {
  path: string;
}

interface ExportPlanResponse {
  path: string;
  fileCount: number;
  files: string[]; // List of created file paths
}

@Post(':id/export')
async exportPlan(
  @Param('id') id: string,
  @Body() request: ExportPlanRequest
): Promise<ExportPlanResponse> {
  const plan = await this.planService.findById(id);

  if (!plan) {
    throw new NotFoundException(`Plan ${id} not found`);
  }

  // CRITICAL: Backend validates path (Phase 0 Task 04 - Security)
  const validationError = this.validateExportPath(request.path);
  if (validationError) {
    throw new BadRequestException(validationError);
  }

  // Check if path exists
  if (await this.fileExists(request.path)) {
    throw new ConflictException(
      `Path already exists: ${request.path}. Use overwrite=true to replace.`
    );
  }

  // Export using MarkdownPlanStorage
  const result = await this.markdownStorage.export(plan, request.path);

  return {
    path: result.path,
    fileCount: result.files.length,
    files: result.files,
  };
}

private validateExportPath(path: string): string | null {
  // Must be within project root
  const resolvedPath = resolve(process.cwd(), path);
  if (!resolvedPath.startsWith(process.cwd())) {
    return 'Path must be within project root';
  }

  // Cannot contain .. (path traversal)
  if (path.includes('..')) {
    return 'Path cannot contain parent directory references (..)';
  }

  // Cannot target sensitive directories
  const sensitivePatterns = [
    /^\.git\//,
    /^node_modules\//,
    /^\.env/,
    /^package\.json$/,
  ];

  if (sensitivePatterns.some(pattern => pattern.test(path))) {
    return 'Cannot export to sensitive directory';
  }

  return null;
}
```

**Electron Configuration:**
```typescript
// main.ts (Electron main process)
import { app, dialog } from 'electron';

// Enable remote module for file dialogs
enableRemoteModule(mainWindow);
```

**Dependencies (Desktop):**
```json
{
  "dependencies": {
    "@electron/remote": "^2.0.0",
    "electron": "^27.0.0"
  }
}
```

**Security Notes:**
- **CRITICAL:** Path validation MUST be performed by backend, NOT client-side (Expert Review Finding C-10)
- Client-side validation was removed as it provides false sense of security
- Backend uses same validation logic as Phase 0 Task 04 (Security Hardening)
- Prevents path traversal attacks (`..` in paths)
- Prevents targeting sensitive files (.git, .env, node_modules)
- Validates path is within project root

**Common Notes (Both Implementations):**
- Export service uses MarkdownPlanStorage for consistent formatting
- Handle special characters in titles (slugify for file names)
- Preserve metadata like acceptance criteria, test cases, notes
- Consider adding export options: include dependencies, include sync metadata, etc.

## References

- Backend API: `POST /api/plans/:id/export`
- Markdown export service: `src/infrastructure/planning/local/markdown-plan-storage.ts`
- Execution plan format: See existing plans in `execution-plans/` directory
