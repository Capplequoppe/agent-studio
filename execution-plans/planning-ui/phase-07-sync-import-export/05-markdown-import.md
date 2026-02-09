# Task 7.5: Markdown Import (REVISED)

## Description

Implement markdown import functionality that reads a structured markdown directory and creates a new plan with epics and work items. Implementation varies based on deployment target decision from Phase 0 Task 00.

**IMPORTANT:** This task has two implementations:
1. **Web Application:** Use ZIP upload (browser FileReader API with JSZip)
2. **Desktop Application:** Use filesystem read (Electron fs API)

The implementation approach depends on the architectural decision made in Phase 0 Task 00.

## Acceptance Criteria

**Common (Both Web and Desktop):**
- [ ] Create `ImportPlanModal.tsx` component
- [ ] "Import from Markdown" button in plans list toolbar
- [ ] "Load Preview" button to parse files
- [ ] Preview after loading:
  - Plan title and description (from README.md)
  - Epic count with titles
  - Work item count per epic
  - Warning if dependencies referenced
- [ ] Import button creates new plan
- [ ] Progress indicator during import
- [ ] Success notification with new plan ID
- [ ] Redirect to new plan detail view
- [ ] Error handling:
  - Invalid markdown structure
  - Missing required fields (title, etc.)
  - Shows specific parsing errors with line numbers
- [ ] Mobile responsive modal
- [ ] No TypeScript errors (`pnpm typecheck`)

**Web Application Specific:**
- [ ] File input for ZIP upload
- [ ] ZIP validation using JSZip
- [ ] Preview parses ZIP contents in browser
- [ ] Import button calls `POST /api/plans/import-zip` with ZIP file
- [ ] Error handling:
  - Invalid ZIP file
  - Corrupt ZIP file
  - Missing README.md in ZIP
  - File size limit exceeded (show max size)

**Desktop Application Specific:**
- [ ] Path input field with browse button
- [ ] Browse opens Electron directory picker
- [ ] Backend validates path (NOT client-side)
- [ ] Import button calls `POST /api/plans/import` with path
- [ ] Error handling:
  - Path not found (backend validation)
  - Invalid path (backend validation)
  - Permission denied

## How It Contributes to the Overall Execution Plan

Markdown import enables importing existing execution plans, migrating from filesystem-based planning, and cloning plans for reuse. It completes the bidirectional filesystem integration.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Import creates new plan aggregate from markdown representation
- **Clean Architecture**:
  - Component handles UI (presentation)
  - Import service handles parsing (application)
  - Filesystem access in infrastructure layer
- **Clean Code**:
  - Clear parsing error messages with context
  - Extract markdown parsing to utility functions
  - Single responsibility per import step
- **SOLID**:
  - **SRP**: Component handles import UI, service handles parsing
  - **OCP**: Easy to support new markdown formats
  - **DIP**: Component depends on import service interface

## Test Cases

```typescript
// Manual testing workflow
// 1. Navigate to /plans
// 2. Click "Import from Markdown" button
// 3. Modal opens with import form
// 4. Path input empty
// 5. Enter path: "execution-plans/planning-bounded-context"
// 6. Click "Load Preview" button
// 7. Loading spinner shows
// 8. Preview displays:
//    - Title: "Planning Bounded Context"
//    - Description: "Implement planning domain..."
//    - Epics: 11 epics listed
//    - Work Items: 65 work items total
//    - Warning: "Note: Dependencies are not imported (add manually)"
// 9. Review epic titles and work item counts
// 10. Click "Import" button
// 11. Progress: "Parsing markdown files..." (20%)
// 12. Progress: "Creating plan..." (40%)
// 13. Progress: "Creating epics..." (60%)
// 14. Progress: "Creating work items..." (80%)
// 15. Progress: "Complete" (100%)
// 16. Success notification: "Plan imported: Planning Bounded Context"
// 17. Redirect to /plans/:newPlanId
// 18. Verify plan details match imported structure
// 19. Verify all epics created
// 20. Verify work items created with correct epic references

// Validation errors
// 21. Click "Import from Markdown" again
// 22. Enter invalid path: "../../../etc"
// 23. Error: "Invalid path: Must be within project root"
// 24. Enter non-existent path: "execution-plans/does-not-exist"
// 25. Click "Load Preview"
// 26. Error: "Path not found: execution-plans/does-not-exist"
// 27. Enter valid but empty directory: "execution-plans/empty"
// 28. Click "Load Preview"
// 29. Error: "Invalid structure: README.md not found"

// Malformed markdown
// 30. Create test directory with invalid README.md (missing title)
// 31. Enter path to test directory
// 32. Click "Load Preview"
// 33. Error: "Parsing error: Plan title not found in README.md"
// 34. Fix README.md (add title)
// 35. Create work item file with invalid format (missing description)
// 36. Click "Load Preview"
// 37. Warning: "1 work item could not be parsed (phase-01/01-task.md)"
// 38. Preview shows partial data
// 39. Option to "Import Anyway" or "Cancel"
// 40. Click "Import Anyway" - imports valid items, skips invalid

// Error handling during import
// 41. Start import with valid path
// 42. Simulate database error (API returns 500)
// 43. Error notification: "Import failed: Internal server error"
// 44. Modal remains open
// 45. Retry - succeeds
```

## Implementation Decision Matrix

Based on Phase 0 Task 00 deployment target decision:

| Deployment Target | Implementation | API Endpoint | Upload Mechanism |
|-------------------|----------------|--------------|------------------|
| Web Application | ZIP upload | `POST /api/plans/import-zip` | Browser FileReader + JSZip |
| Desktop Application | Filesystem read | `POST /api/plans/import` | Electron dialog + fs API |

**Security Note:** Path validation is performed by **BACKEND ONLY** (Expert Review Finding C-10). Client-side path validation was removed as it provides a false sense of security and is bypassable.

## Additional Notes

### Web Application Implementation (ZIP Upload)

```tsx
import JSZip from 'jszip';

interface ImportPreview {
  title: string;
  description: string;
  epics: Array<{
    title: string;
    workItemCount: number;
  }>;
  totalWorkItems: number;
  warnings: string[];
}

function ImportPlanModal({ isOpen, onClose, onImportSuccess }: Props) {
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setZipFile(file);
      setPreview(null);
      setLoadError(null);
    }
  };

  const loadPreview = useMutation({
    mutationFn: async (file: File) => {
      // Validate file size (10MB limit)
      const MAX_SIZE = 10 * 1024 * 1024;
      if (file.size > MAX_SIZE) {
        throw new Error(`File size exceeds 10MB limit (${Math.round(file.size / 1024 / 1024)}MB)`);
      }

      // Validate ZIP format
      let zip: JSZip;
      try {
        const arrayBuffer = await file.arrayBuffer();
        zip = await JSZip.loadAsync(arrayBuffer);
      } catch (error) {
        throw new Error(`Invalid ZIP file: ${error.message}`);
      }

      // Validate structure
      const files = Object.keys(zip.files);
      if (files.length === 0) {
        throw new Error('ZIP file is empty');
      }

      const readmeFile = zip.file(/README\.md$/i)?.[0];
      if (!readmeFile) {
        throw new Error('Invalid structure: README.md not found in ZIP');
      }

      // Parse preview from ZIP contents
      const readmeContent = await readmeFile.async('text');
      const titleMatch = readmeContent.match(/^#\s+(.+)$/m);
      const descriptionMatch = readmeContent.match(/^##\s+Overview\s*\n\n(.+?)(\n\n|$)/ms);

      if (!titleMatch) {
        throw new Error('Parsing error: Plan title not found in README.md');
      }

      // Parse epics from phase directories
      const phaseFiles = Object.keys(zip.files).filter(f => f.match(/phase-\d+-/));
      const phaseDirs = [...new Set(phaseFiles.map(f => f.split('/')[0]))];

      const epics = await Promise.all(
        phaseDirs.map(async phaseDir => {
          const phaseReadme = zip.file(`${phaseDir}/README.md`);
          let title = phaseDir.replace(/^phase-\d+-/, '').replace(/-/g, ' ');

          if (phaseReadme) {
            const content = await phaseReadme.async('text');
            const match = content.match(/^#\s+(.+)$/m);
            if (match) {
              title = match[1];
            }
          }

          const workItemFiles = Object.keys(zip.files).filter(
            f => f.startsWith(`${phaseDir}/`) && f.match(/\d+-.*\.md$/) && !f.endsWith('README.md')
          );

          return {
            title,
            workItemCount: workItemFiles.length,
          };
        })
      );

      const totalWorkItems = epics.reduce((sum, epic) => sum + epic.workItemCount, 0);

      return {
        title: titleMatch[1],
        description: descriptionMatch?.[1] || '',
        epics,
        totalWorkItems,
        warnings: [],
      };
    },
    onSuccess: data => {
      setPreview(data);
      setLoadError(null);
    },
    onError: (error: Error) => {
      setPreview(null);
      setLoadError(error.message);
    },
  });

  const importPlan = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/plans/import-zip', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Import failed');
      }

      return response.json();
    },
    onSuccess: result => {
      toast.success(`Plan imported: ${result.plan.title}`);
      onImportSuccess(result.plan.id);
      onClose();
    },
    onError: (error: Error) => {
      toast.error(`Import failed: ${error.message}`);
    },
  });

  const handleLoadPreview = () => {
    if (!zipFile) {
      setLoadError('Please select a ZIP file');
      return;
    }
    loadPreview.mutate(zipFile);
  };

  const handleImport = () => {
    if (!zipFile) {
      toast.error('Please select a ZIP file');
      return;
    }
    importPlan.mutate(zipFile);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Import Plan from Markdown">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">
            Markdown ZIP File
          </label>
          <input
            type="file"
            accept=".zip"
            onChange={handleFileChange}
            className="w-full"
          />
          {loadError && (
            <p className="text-sm text-red-600 mt-1">✗ {loadError}</p>
          )}
          <p className="text-sm text-gray-500 mt-1">
            Upload a ZIP file containing markdown directory structure (max 10MB)
          </p>
        </div>

        <button
          onClick={handleLoadPreview}
          disabled={!zipFile || loadPreview.isPending}
          className="w-full"
        >
          {loadPreview.isPending ? 'Loading...' : 'Load Preview'}
        </button>

        {preview && (
          <div className="bg-gray-50 rounded p-4 space-y-3">
            <div>
              <h4 className="font-semibold">{preview.title}</h4>
              <p className="text-sm text-gray-600 mt-1">
                {preview.description}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">Epics:</span>
                <span className="ml-2">{preview.epics.length}</span>
              </div>
              <div>
                <span className="font-medium">Work Items:</span>
                <span className="ml-2">{preview.totalWorkItems}</span>
              </div>
            </div>

            <div>
              <h5 className="text-sm font-medium mb-2">Epics</h5>
              <ul className="text-sm space-y-1">
                {preview.epics.map((epic, index) => (
                  <li key={index} className="text-gray-700">
                    {epic.title} ({epic.workItemCount} work items)
                  </li>
                ))}
              </ul>
            </div>

            {preview.warnings.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded p-3">
                <h5 className="text-sm font-medium text-yellow-800 mb-1">
                  Warnings
                </h5>
                <ul className="text-sm text-yellow-700 space-y-1">
                  {preview.warnings.map((warning, index) => (
                    <li key={index}>⚠ {warning}</li>
                  ))}
                </ul>
              </div>
            )}

            <p className="text-xs text-gray-500">
              Note: Dependencies are not imported and must be added manually.
            </p>
          </div>
        )}

        <div className="flex gap-2 justify-end">
          <button onClick={onClose}>Cancel</button>
          <button
            onClick={handleImport}
            disabled={!preview || importPlan.isPending}
            className="bg-blue-600 text-white"
          >
            {importPlan.isPending ? 'Importing...' : 'Import'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
```

**Backend API (Web):**
```typescript
// POST /api/plans/import-zip
// Accepts: multipart/form-data with 'file' field
@Post('import-zip')
@UseInterceptors(FileInterceptor('file', {
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== 'application/zip') {
      cb(new BadRequestException('Only ZIP files are allowed'), false);
    } else {
      cb(null, true);
    }
  },
}))
async importPlanFromZip(
  @UploadedFile() file: Express.Multer.File
): Promise<ImportPlanResponse> {
  if (!file) {
    throw new BadRequestException('No file uploaded');
  }

  try {
    // Parse ZIP in memory
    const zip = await JSZip.loadAsync(file.buffer);

    // Validate structure
    const readmeFile = zip.file(/README\.md$/i)?.[0];
    if (!readmeFile) {
      throw new BadRequestException('Invalid structure: README.md not found');
    }

    // Parse markdown files from ZIP
    const markdownFiles: Record<string, string> = {};

    for (const [path, zipEntry] of Object.entries(zip.files)) {
      if (!zipEntry.dir && path.endsWith('.md')) {
        markdownFiles[path] = await zipEntry.async('text');
      }
    }

    // Use markdown parser to create plan
    const plan = await this.markdownImporter.parse(markdownFiles);

    // Save plan
    await this.planRepository.save(plan);

    return { plan };
  } catch (error) {
    if (error instanceof BadRequestException) {
      throw error;
    }
    throw new BadRequestException(`Import failed: ${error.message}`);
  }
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

**Error Handling (Web):**
```typescript
// Corrupt ZIP file
try {
  const arrayBuffer = await file.arrayBuffer();
  zip = await JSZip.loadAsync(arrayBuffer);
} catch (error) {
  toast.error(`Invalid or corrupt ZIP file: ${error.message}`);
  return;
}

// File size limit
const MAX_SIZE = 10 * 1024 * 1024; // 10MB
if (file.size > MAX_SIZE) {
  toast.error(
    `File too large (${Math.round(file.size / 1024 / 1024)}MB). Maximum size is 10MB.`
  );
  return;
}

// Missing README.md
const readmeFile = zip.file(/README\.md$/i)?.[0];
if (!readmeFile) {
  toast.error('Invalid ZIP structure: README.md not found');
  return;
}
```

### Desktop Application Implementation (Filesystem Read)

- Implementation structure (Desktop):
  ```tsx
  interface ImportPreview {
    title: string;
    description: string;
    epics: Array<{
      title: string;
      workItemCount: number;
    }>;
    totalWorkItems: number;
    warnings: string[];
  }

  function ImportPlanModal({ isOpen, onClose, onImportSuccess }: Props) {
    const [importPath, setImportPath] = useState('');
    const [preview, setPreview] = useState<ImportPreview | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);

    const loadPreview = useMutation({
      mutationFn: (path: string) => api.loadImportPreview(path),
      onSuccess: data => {
        setPreview(data);
        setLoadError(null);
      },
      onError: (error: ApiError) => {
        setPreview(null);
        setLoadError(error.message);
      },
    });

    const importPlan = useMutation({
      mutationFn: (path: string) => api.importPlan(path),
      onSuccess: result => {
        toast.success(`Plan imported: ${result.plan.title}`);
        onImportSuccess(result.plan.id);
        onClose();
      },
      onError: (error: ApiError) => {
        toast.error(`Import failed: ${error.message}`);
      },
    });

    const handleLoadPreview = () => {
      const validationError = validateImportPath(importPath);
      if (validationError) {
        setLoadError(validationError);
        return;
      }
      loadPreview.mutate(importPath);
    };

    const handleImport = () => {
      importPlan.mutate(importPath);
    };

    return (
      <Modal isOpen={isOpen} onClose={onClose} title="Import Plan from Markdown">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              Markdown Directory Path
            </label>
            <input
              type="text"
              value={importPath}
              onChange={e => setImportPath(e.target.value)}
              placeholder="execution-plans/my-plan"
              className="w-full"
            />
            {loadError && (
              <p className="text-sm text-red-600 mt-1">✗ {loadError}</p>
            )}
          </div>

          <button
            onClick={handleLoadPreview}
            disabled={!importPath || loadPreview.isPending}
            className="w-full"
          >
            {loadPreview.isPending ? 'Loading...' : 'Load Preview'}
          </button>

          {preview && (
            <div className="bg-gray-50 rounded p-4 space-y-3">
              <div>
                <h4 className="font-semibold">{preview.title}</h4>
                <p className="text-sm text-gray-600 mt-1">
                  {preview.description}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">Epics:</span>
                  <span className="ml-2">{preview.epics.length}</span>
                </div>
                <div>
                  <span className="font-medium">Work Items:</span>
                  <span className="ml-2">{preview.totalWorkItems}</span>
                </div>
              </div>

              <div>
                <h5 className="text-sm font-medium mb-2">Epics</h5>
                <ul className="text-sm space-y-1">
                  {preview.epics.map((epic, index) => (
                    <li key={index} className="text-gray-700">
                      {epic.title} ({epic.workItemCount} work items)
                    </li>
                  ))}
                </ul>
              </div>

              {preview.warnings.length > 0 && (
                <div className="bg-yellow-50 border border-yellow-200 rounded p-3">
                  <h5 className="text-sm font-medium text-yellow-800 mb-1">
                    Warnings
                  </h5>
                  <ul className="text-sm text-yellow-700 space-y-1">
                    {preview.warnings.map((warning, index) => (
                      <li key={index}>⚠ {warning}</li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-xs text-gray-500">
                Note: Dependencies are not imported and must be added manually.
              </p>
            </div>
          )}

          <div className="flex gap-2 justify-end">
            <button onClick={onClose}>Cancel</button>
            <button
              onClick={handleImport}
              disabled={!preview || importPlan.isPending}
              className="bg-blue-600 text-white"
            >
              {importPlan.isPending ? 'Importing...' : 'Import'}
            </button>
          </div>
        </div>
      </Modal>
    );
  }

```tsx
import { dialog } from '@electron/remote'; // Electron API

interface ImportPreview {
  title: string;
  description: string;
  epics: Array<{
    title: string;
    workItemCount: number;
  }>;
  totalWorkItems: number;
  warnings: string[];
}

function ImportPlanModal({ isOpen, onClose, onImportSuccess }: Props) {
  const [importPath, setImportPath] = useState('');
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const handleBrowse = async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory'],
      defaultPath: importPath || 'execution-plans',
    });

    if (!result.canceled && result.filePaths[0]) {
      setImportPath(result.filePaths[0]);
    }
  };

  const loadPreview = useMutation({
    mutationFn: (path: string) => api.loadImportPreview(path),
    onSuccess: data => {
      setPreview(data);
      setLoadError(null);
    },
    onError: (error: ApiError) => {
      setPreview(null);
      // Backend validates path and returns specific errors
      setLoadError(error.message);
    },
  });

  const importPlan = useMutation({
    mutationFn: (path: string) => api.importPlan(path),
    onSuccess: result => {
      toast.success(`Plan imported: ${result.plan.title}`);
      onImportSuccess(result.plan.id);
      onClose();
    },
    onError: (error: ApiError) => {
      toast.error(`Import failed: ${error.message}`);
    },
  });

  const handleLoadPreview = () => {
    if (!importPath.trim()) {
      setLoadError('Path is required');
      return;
    }

    // NOTE: Path validation is performed by BACKEND, not client
    // Client-side validation was removed per security review finding C-10
    loadPreview.mutate(importPath);
  };

  const handleImport = () => {
    importPlan.mutate(importPath);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Import Plan from Markdown">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">
            Markdown Directory Path
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={importPath}
              onChange={e => setImportPath(e.target.value)}
              placeholder="execution-plans/my-plan"
              className="flex-1"
            />
            <button onClick={handleBrowse} className="px-3">
              Browse
            </button>
          </div>
          {loadError && (
            <p className="text-sm text-red-600 mt-1">✗ {loadError}</p>
          )}
          <p className="text-sm text-gray-500 mt-1">
            Path validation is performed by the backend
          </p>
        </div>

        <button
          onClick={handleLoadPreview}
          disabled={!importPath || loadPreview.isPending}
          className="w-full"
        >
          {loadPreview.isPending ? 'Loading...' : 'Load Preview'}
        </button>

        {preview && (
          <div className="bg-gray-50 rounded p-4 space-y-3">
            <div>
              <h4 className="font-semibold">{preview.title}</h4>
              <p className="text-sm text-gray-600 mt-1">
                {preview.description}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">Epics:</span>
                <span className="ml-2">{preview.epics.length}</span>
              </div>
              <div>
                <span className="font-medium">Work Items:</span>
                <span className="ml-2">{preview.totalWorkItems}</span>
              </div>
            </div>

            <div>
              <h5 className="text-sm font-medium mb-2">Epics</h5>
              <ul className="text-sm space-y-1">
                {preview.epics.map((epic, index) => (
                  <li key={index} className="text-gray-700">
                    {epic.title} ({epic.workItemCount} work items)
                  </li>
                ))}
              </ul>
            </div>

            {preview.warnings.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded p-3">
                <h5 className="text-sm font-medium text-yellow-800 mb-1">
                  Warnings
                </h5>
                <ul className="text-sm text-yellow-700 space-y-1">
                  {preview.warnings.map((warning, index) => (
                    <li key={index}>⚠ {warning}</li>
                  ))}
                </ul>
              </div>
            )}

            <p className="text-xs text-gray-500">
              Note: Dependencies are not imported and must be added manually.
            </p>
          </div>
        )}

        <div className="flex gap-2 justify-end">
          <button onClick={onClose}>Cancel</button>
          <button
            onClick={handleImport}
            disabled={!preview || importPlan.isPending}
            className="bg-blue-600 text-white"
          >
            {importPlan.isPending ? 'Importing...' : 'Import'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
```

**Backend APIs (Desktop):**
  ```typescript
```typescript
// POST /api/plans/import/preview
interface ImportPreviewRequest {
  path: string;
}

interface ImportPreviewResponse {
  title: string;
  description: string;
  epics: Array<{
    title: string;
    workItemCount: number;
  }>;
  totalWorkItems: number;
  warnings: string[]; // Parsing issues, missing fields, etc.
}

// POST /api/plans/import
interface ImportPlanRequest {
  path: string;
}

interface ImportPlanResponse {
  plan: Plan; // Newly created plan
}

@Post('import/preview')
async loadImportPreview(
  @Body() request: ImportPreviewRequest
): Promise<ImportPreviewResponse> {
  // CRITICAL: Backend validates path (Phase 0 Task 04 - Security)
  const validationError = this.validateImportPath(request.path);
  if (validationError) {
    throw new BadRequestException(validationError);
  }

  // Check path exists and is a directory
  const stats = await fs.stat(request.path).catch(() => null);
  if (!stats) {
    throw new NotFoundException(`Path not found: ${request.path}`);
  }
  if (!stats.isDirectory()) {
    throw new BadRequestException(`Path is not a directory: ${request.path}`);
  }

  // Validate structure
  const readmePath = path.join(request.path, 'README.md');
  if (!await fs.pathExists(readmePath)) {
    throw new BadRequestException('Invalid structure: README.md not found');
  }

  // Parse preview (doesn't create plan, just reads metadata)
  const preview = await this.markdownImporter.parsePreview(request.path);

  return preview;
}

@Post('import')
async importPlan(
  @Body() request: ImportPlanRequest
): Promise<ImportPlanResponse> {
  // CRITICAL: Backend validates path (Phase 0 Task 04 - Security)
  const validationError = this.validateImportPath(request.path);
  if (validationError) {
    throw new BadRequestException(validationError);
  }

  // Check path exists and is a directory
  const stats = await fs.stat(request.path).catch(() => null);
  if (!stats) {
    throw new NotFoundException(`Path not found: ${request.path}`);
  }
  if (!stats.isDirectory()) {
    throw new BadRequestException(`Path is not a directory: ${request.path}`);
  }

  // Import plan from markdown
  const plan = await this.markdownImporter.import(request.path);

  // Save plan
  await this.planRepository.save(plan);

  return { plan };
}

private validateImportPath(path: string): string | null {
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
  ];

  if (sensitivePatterns.some(pattern => pattern.test(path))) {
    return 'Cannot import from sensitive directory';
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
- Prevents accessing sensitive files (.git, .env, node_modules)
- Validates path is within project root
- Validates path exists and is a directory

**Common Notes (Both Implementations):**
- Import creates new IDs (doesn't preserve original IDs)
- Dependencies are not imported (would require complex ID mapping)
- Import is idempotent (re-importing creates a new plan)
- Consider adding "Overwrite existing plan" option if plan with same title exists
- Show progress per epic during import for large plans
- Markdown parser uses MarkdownPlanStorage for consistency with export

## References

- Backend API: `POST /api/plans/import/preview`, `POST /api/plans/import`
- Markdown parser: `src/infrastructure/planning/local/markdown-parser.ts`
- Import service: `src/application/planning/orchestrators/plan-import.orchestrator.ts`
