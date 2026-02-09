import { describe, expect, it } from 'vitest';
import { isOk } from '../../shared/result.js';
import { WorkItemMetadata } from './work-item-metadata.vo.js';

describe('WorkItemMetadata', () => {
  describe('create', () => {
    it('should create WorkItemMetadata with valid template type and data', () => {
      const templateType = 'execution-plan';
      const data = {
        files: ['file1.ts', 'file2.ts'],
        testCases: 'Test cases description',
      };

      const result = WorkItemMetadata.create(templateType, data);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const metadata = result.value;
        expect(metadata.templateType).toBe(templateType);
        expect(metadata.data).toEqual(data);
      }
    });

    it('should create WorkItemMetadata with empty data object', () => {
      const templateType = 'simple';
      const data = {};

      const result = WorkItemMetadata.create(templateType, data);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const metadata = result.value;
        expect(metadata.templateType).toBe(templateType);
        expect(metadata.data).toEqual({});
      }
    });

    it('should create WorkItemMetadata with nested data', () => {
      const templateType = 'complex';
      const data = {
        nested: {
          level1: {
            level2: 'value',
          },
        },
        array: [1, 2, 3],
      };

      const result = WorkItemMetadata.create(templateType, data);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const metadata = result.value;
        expect(metadata.data).toEqual(data);
      }
    });
  });

  describe('templateType', () => {
    it('should retrieve the template type', () => {
      const templateType = 'custom-template';
      const result = WorkItemMetadata.create(templateType, {});

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const metadata = result.value;
        expect(metadata.templateType).toBe(templateType);
      }
    });
  });

  describe('data', () => {
    it('should retrieve the data', () => {
      const data = { key1: 'value1', key2: 42 };
      const result = WorkItemMetadata.create('test', data);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const metadata = result.value;
        expect(metadata.data).toEqual(data);
      }
    });

    it('should return readonly data', () => {
      const data = { mutable: 'value' };
      const result = WorkItemMetadata.create('test', data);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const metadata = result.value;
        // The returned data should be readonly
        expect(metadata.data).toEqual(data);
      }
    });
  });

  describe('getExecutionPlanData', () => {
    it('should return typed data for execution-plan template', () => {
      const data = {
        files: ['src/file1.ts', 'src/file2.ts'],
        testCases: 'Unit tests for feature X',
        additionalNotes: 'Some additional notes',
        architectureNotes: 'Architecture considerations',
      };

      const result = WorkItemMetadata.create('execution-plan', data);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const metadata = result.value;
        const executionPlanData = metadata.getExecutionPlanData();

        expect(executionPlanData).toBeDefined();
        expect(executionPlanData?.files).toEqual([
          'src/file1.ts',
          'src/file2.ts',
        ]);
        expect(executionPlanData?.testCases).toBe('Unit tests for feature X');
        expect(executionPlanData?.additionalNotes).toBe(
          'Some additional notes',
        );
        expect(executionPlanData?.architectureNotes).toBe(
          'Architecture considerations',
        );
      }
    });

    it('should return undefined for non-execution-plan template', () => {
      const data = {
        files: ['file1.ts'],
        testCases: 'tests',
      };

      const result = WorkItemMetadata.create('other-template', data);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const metadata = result.value;
        const executionPlanData = metadata.getExecutionPlanData();

        expect(executionPlanData).toBeUndefined();
      }
    });

    it('should handle partial execution-plan data', () => {
      const data = {
        files: ['file1.ts'],
        // testCases, additionalNotes, architectureNotes are optional
      };

      const result = WorkItemMetadata.create('execution-plan', data);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const metadata = result.value;
        const executionPlanData = metadata.getExecutionPlanData();

        expect(executionPlanData).toBeDefined();
        expect(executionPlanData?.files).toEqual(['file1.ts']);
        expect(executionPlanData?.testCases).toBeUndefined();
        expect(executionPlanData?.additionalNotes).toBeUndefined();
        expect(executionPlanData?.architectureNotes).toBeUndefined();
      }
    });

    it('should handle execution-plan data with no optional fields', () => {
      const data = {};

      const result = WorkItemMetadata.create('execution-plan', data);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const metadata = result.value;
        const executionPlanData = metadata.getExecutionPlanData();

        expect(executionPlanData).toBeDefined();
        expect(executionPlanData?.files).toBeUndefined();
        expect(executionPlanData?.testCases).toBeUndefined();
        expect(executionPlanData?.additionalNotes).toBeUndefined();
        expect(executionPlanData?.architectureNotes).toBeUndefined();
      }
    });
  });

  describe('equality', () => {
    it('should consider two WorkItemMetadata with same template type and data as equal', () => {
      const templateType = 'execution-plan';
      const data = {
        files: ['file1.ts'],
        testCases: 'Test cases',
      };

      const metadata1Result = WorkItemMetadata.create(templateType, data);
      const metadata2Result = WorkItemMetadata.create(templateType, data);

      expect(isOk(metadata1Result)).toBe(true);
      expect(isOk(metadata2Result)).toBe(true);

      if (isOk(metadata1Result) && isOk(metadata2Result)) {
        const metadata1 = metadata1Result.value;
        const metadata2 = metadata2Result.value;
        expect(metadata1.equals(metadata2)).toBe(true);
      }
    });

    it('should consider two WorkItemMetadata with different template types as not equal', () => {
      const data = { key: 'value' };

      const metadata1Result = WorkItemMetadata.create('template1', data);
      const metadata2Result = WorkItemMetadata.create('template2', data);

      expect(isOk(metadata1Result)).toBe(true);
      expect(isOk(metadata2Result)).toBe(true);

      if (isOk(metadata1Result) && isOk(metadata2Result)) {
        const metadata1 = metadata1Result.value;
        const metadata2 = metadata2Result.value;
        expect(metadata1.equals(metadata2)).toBe(false);
      }
    });

    it('should consider two WorkItemMetadata with different data as not equal', () => {
      const templateType = 'execution-plan';

      const metadata1Result = WorkItemMetadata.create(templateType, {
        files: ['file1.ts'],
      });
      const metadata2Result = WorkItemMetadata.create(templateType, {
        files: ['file2.ts'],
      });

      expect(isOk(metadata1Result)).toBe(true);
      expect(isOk(metadata2Result)).toBe(true);

      if (isOk(metadata1Result) && isOk(metadata2Result)) {
        const metadata1 = metadata1Result.value;
        const metadata2 = metadata2Result.value;
        expect(metadata1.equals(metadata2)).toBe(false);
      }
    });

    it('should return false when comparing with null', () => {
      const result = WorkItemMetadata.create('test', {});

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const metadata = result.value;
        expect(metadata.equals(null)).toBe(false);
      }
    });

    it('should return false when comparing with undefined', () => {
      const result = WorkItemMetadata.create('test', {});

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const metadata = result.value;
        expect(metadata.equals(undefined)).toBe(false);
      }
    });
  });
});
