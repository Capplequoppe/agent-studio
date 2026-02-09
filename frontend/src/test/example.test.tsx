import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

describe('Example Test Suite', () => {
  it('should pass a basic assertion', () => {
    expect(1 + 1).toBe(2);
  });

  it('should render a simple component', () => {
    const TestComponent = () => <div>Hello, Test!</div>;
    render(<TestComponent />);
    expect(screen.getByText('Hello, Test!')).toBeInTheDocument();
  });
});
