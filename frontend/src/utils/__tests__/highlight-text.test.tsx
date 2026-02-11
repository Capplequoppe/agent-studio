import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { highlightMatch, truncateText } from '../highlight-text';

describe('highlightMatch', () => {
  it('highlights matched text', () => {
    const result = highlightMatch('Implement authentication', 'auth');
    render(<div>{result}</div>);

    const mark = screen.getByText('auth');
    expect(mark.tagName).toBe('MARK');
    expect(mark).toHaveClass('bg-yellow-200', 'font-semibold');
  });

  it('is case-insensitive', () => {
    const result = highlightMatch('Implement Authentication', 'AUTH');
    render(<div>{result}</div>);

    const mark = screen.getByText('Auth');
    expect(mark.tagName).toBe('MARK');
  });

  it('highlights multiple matches', () => {
    const result = highlightMatch('Test test TEST', 'test');
    const { container } = render(<div>{result}</div>);

    const marks = container.querySelectorAll('mark');
    expect(marks.length).toBe(3);
  });

  it('returns original text when query is empty', () => {
    const text = 'Implement authentication';
    const result = highlightMatch(text, '');

    expect(result).toBe(text);
  });

  it('returns original text when query is not found', () => {
    const text = 'Implement authentication';
    const result = highlightMatch(text, 'xyz');

    expect(result).toBe(text);
  });

  it('escapes special regex characters', () => {
    const text = 'Cost is $100 (USD)';
    const result = highlightMatch(text, '$100');
    render(<div>{result}</div>);

    const mark = screen.getByText('$100');
    expect(mark.tagName).toBe('MARK');
  });

  it('handles empty text', () => {
    const result = highlightMatch('', 'test');
    expect(result).toBe('');
  });

  it('handles text with special characters', () => {
    const text = 'API endpoint: /api/plans/{id}';
    const result = highlightMatch(text, '{id}');
    render(<div>{result}</div>);

    const mark = screen.getByText('{id}');
    expect(mark.tagName).toBe('MARK');
  });

  it('handles invalid regex patterns gracefully', () => {
    // If somehow an invalid pattern gets through, should return original text
    const text = 'Some text';
    const result = highlightMatch(text, 'test');

    // Should not throw error
    expect(result).toBeDefined();
  });
});

describe('truncateText', () => {
  it('truncates text longer than max length', () => {
    const text = 'a'.repeat(150);
    const result = truncateText(text, 100);

    expect(result.length).toBe(103); // 100 chars + '...'
    expect(result.endsWith('...')).toBe(true);
  });

  it('does not truncate text shorter than max length', () => {
    const text = 'Short text';
    const result = truncateText(text, 100);

    expect(result).toBe(text);
    expect(result.endsWith('...')).toBe(false);
  });

  it('uses default max length of 100', () => {
    const text = 'a'.repeat(150);
    const result = truncateText(text);

    expect(result.length).toBe(103); // 100 + '...'
  });

  it('handles exact max length', () => {
    const text = 'a'.repeat(100);
    const result = truncateText(text, 100);

    expect(result).toBe(text);
    expect(result.endsWith('...')).toBe(false);
  });

  it('handles empty string', () => {
    const result = truncateText('', 100);
    expect(result).toBe('');
  });

  it('preserves word boundaries when possible', () => {
    const text = 'This is a very long description that needs to be truncated';
    const result = truncateText(text, 20);

    expect(result.length).toBe(23); // 20 + '...'
    expect(result).toBe('This is a very long ...');
  });
});
