import { renderHook } from '@testing-library/react';
import { act } from 'react';
import { describe, expect, it } from 'vitest';
import type { TableColumn } from '../useSortableTable';
import { useSortableTable } from '../useSortableTable';

interface TestItem {
  id: string;
  name: string;
  age: number;
  status: 'active' | 'inactive';
}

describe('useSortableTable', () => {
  const testData: TestItem[] = [
    { id: '1', name: 'Alice', age: 30, status: 'active' },
    { id: '2', name: 'Bob', age: 25, status: 'inactive' },
    { id: '3', name: 'Charlie', age: 35, status: 'active' },
    { id: '4', name: 'Diana', age: 28, status: 'inactive' },
  ];

  const columns: TableColumn<TestItem>[] = [
    {
      key: 'name',
      header: 'Name',
      sortable: true,
      render: (item) => item.name,
      sortFn: (a, b) => a.name.localeCompare(b.name),
    },
    {
      key: 'age',
      header: 'Age',
      sortable: true,
      render: (item) => item.age,
      sortFn: (a, b) => a.age - b.age,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (item) => item.status,
      sortFn: (a, b) => a.status.localeCompare(b.status),
    },
  ];

  it('returns unsorted data initially', () => {
    const { result } = renderHook(() => useSortableTable(testData, columns));

    expect(result.current.sortedData).toEqual(testData);
    expect(result.current.sortConfig).toEqual({ key: '', direction: 'asc' });
  });

  it('sorts data by name in ascending order', () => {
    const { result } = renderHook(() => useSortableTable(testData, columns));

    act(() => {
      result.current.handleSort('name');
    });

    expect(result.current.sortedData[0]?.name).toBe('Alice');
    expect(result.current.sortedData[1]?.name).toBe('Bob');
    expect(result.current.sortedData[2]?.name).toBe('Charlie');
    expect(result.current.sortedData[3]?.name).toBe('Diana');
    expect(result.current.sortConfig).toEqual({
      key: 'name',
      direction: 'asc',
    });
  });

  it('reverses sort direction when clicking same column twice', () => {
    const { result } = renderHook(() => useSortableTable(testData, columns));

    // First click - ascending
    act(() => {
      result.current.handleSort('name');
    });

    expect(result.current.sortConfig.direction).toBe('asc');

    // Second click - descending
    act(() => {
      result.current.handleSort('name');
    });

    expect(result.current.sortedData[0]?.name).toBe('Diana');
    expect(result.current.sortedData[1]?.name).toBe('Charlie');
    expect(result.current.sortedData[2]?.name).toBe('Bob');
    expect(result.current.sortedData[3]?.name).toBe('Alice');
    expect(result.current.sortConfig).toEqual({
      key: 'name',
      direction: 'desc',
    });
  });

  it('switches to new column when clicking different column', () => {
    const { result } = renderHook(() => useSortableTable(testData, columns));

    // Sort by name first
    act(() => {
      result.current.handleSort('name');
    });

    expect(result.current.sortConfig.key).toBe('name');

    // Switch to age sorting
    act(() => {
      result.current.handleSort('age');
    });

    expect(result.current.sortedData[0]?.age).toBe(25); // Bob
    expect(result.current.sortedData[1]?.age).toBe(28); // Diana
    expect(result.current.sortedData[2]?.age).toBe(30); // Alice
    expect(result.current.sortedData[3]?.age).toBe(35); // Charlie
    expect(result.current.sortConfig).toEqual({ key: 'age', direction: 'asc' });
  });

  it('sorts by age in ascending order', () => {
    const { result } = renderHook(() => useSortableTable(testData, columns));

    act(() => {
      result.current.handleSort('age');
    });

    expect(result.current.sortedData[0]?.age).toBe(25);
    expect(result.current.sortedData[1]?.age).toBe(28);
    expect(result.current.sortedData[2]?.age).toBe(30);
    expect(result.current.sortedData[3]?.age).toBe(35);
  });

  it('sorts by age in descending order', () => {
    const { result } = renderHook(() => useSortableTable(testData, columns));

    act(() => {
      result.current.handleSort('age');
    });

    act(() => {
      result.current.handleSort('age');
    });

    expect(result.current.sortedData[0]?.age).toBe(35);
    expect(result.current.sortedData[1]?.age).toBe(30);
    expect(result.current.sortedData[2]?.age).toBe(28);
    expect(result.current.sortedData[3]?.age).toBe(25);
  });

  it('returns original data if sortFn is not provided', () => {
    const columnsWithoutSortFn: TableColumn<TestItem>[] = [
      {
        key: 'name',
        header: 'Name',
        sortable: true,
        render: (item) => item.name,
        // No sortFn provided
      },
    ];

    const { result } = renderHook(() =>
      useSortableTable(testData, columnsWithoutSortFn),
    );

    act(() => {
      result.current.handleSort('name');
    });

    expect(result.current.sortedData).toEqual(testData);
  });

  it('handles empty data array', () => {
    const { result } = renderHook(() => useSortableTable([], columns));

    expect(result.current.sortedData).toEqual([]);

    act(() => {
      result.current.handleSort('name');
    });

    expect(result.current.sortedData).toEqual([]);
  });

  it('does not mutate original data array', () => {
    const originalData = [...testData];
    const { result } = renderHook(() => useSortableTable(testData, columns));

    act(() => {
      result.current.handleSort('name');
    });

    expect(testData).toEqual(originalData);
  });

  it('re-sorts when data changes', () => {
    const { result, rerender } = renderHook(
      ({ data }) => useSortableTable(data, columns),
      {
        initialProps: { data: testData },
      },
    );

    // Sort by name
    act(() => {
      result.current.handleSort('name');
    });

    expect(result.current.sortedData[0]?.name).toBe('Alice');

    // Update data with new item at beginning
    const newData: TestItem[] = [
      { id: '5', name: 'Aaron', age: 40, status: 'active' as const },
      ...testData,
    ];

    rerender({ data: newData });

    // Should re-sort with new data
    expect(result.current.sortedData[0]?.name).toBe('Aaron');
  });

  it('handles sorting with identical values', () => {
    const duplicateData: TestItem[] = [
      { id: '1', name: 'Alice', age: 30, status: 'active' },
      { id: '2', name: 'Alice', age: 25, status: 'active' },
      { id: '3', name: 'Alice', age: 35, status: 'active' },
    ];

    const { result } = renderHook(() =>
      useSortableTable(duplicateData, columns),
    );

    act(() => {
      result.current.handleSort('name');
    });

    // All names are the same, so order should be stable
    expect(result.current.sortedData).toHaveLength(3);
    expect(
      result.current.sortedData.every((item) => item.name === 'Alice'),
    ).toBe(true);
  });
});
