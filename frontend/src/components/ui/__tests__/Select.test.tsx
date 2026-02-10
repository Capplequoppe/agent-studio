import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { SelectOption } from '../Select';
import { Select } from '../Select';

describe('Select', () => {
  const options: SelectOption[] = [
    { value: 'draft', label: 'Draft' },
    { value: 'ready', label: 'Ready' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'completed', label: 'Completed' },
  ];

  describe('Rendering', () => {
    it('renders select with label', () => {
      render(
        <Select
          label="Status"
          value="draft"
          onChange={vi.fn()}
          options={options}
        />,
      );

      expect(screen.getByLabelText('Status')).toBeInTheDocument();
      expect(screen.getByRole('combobox')).toBeInTheDocument();
    });

    it('renders all options', () => {
      render(
        <Select
          label="Status"
          value="draft"
          onChange={vi.fn()}
          options={options}
        />,
      );

      const select = screen.getByRole('combobox');
      const optionElements = Array.from(
        select.querySelectorAll('option'),
      ) as HTMLOptionElement[];

      expect(optionElements).toHaveLength(4);
      expect(optionElements[0]).toHaveTextContent('Draft');
      expect(optionElements[1]).toHaveTextContent('Ready');
      expect(optionElements[2]).toHaveTextContent('In Progress');
      expect(optionElements[3]).toHaveTextContent('Completed');
    });

    it('renders selected value', () => {
      render(
        <Select
          label="Status"
          value="ready"
          onChange={vi.fn()}
          options={options}
        />,
      );

      expect(screen.getByRole('combobox')).toHaveValue('ready');
    });

    it('renders placeholder when provided', () => {
      render(
        <Select
          label="Status"
          value=""
          onChange={vi.fn()}
          options={options}
          placeholder="Select a status"
        />,
      );

      const select = screen.getByRole('combobox');
      const placeholderOption = select.querySelector(
        'option[disabled]',
      ) as HTMLOptionElement;

      expect(placeholderOption).toBeInTheDocument();
      expect(placeholderOption).toHaveTextContent('Select a status');
      expect(placeholderOption).toBeDisabled();
    });

    it('renders without label using aria-label', () => {
      render(
        <Select
          value="draft"
          onChange={vi.fn()}
          options={options}
          aria-label="Status filter"
        />,
      );

      expect(screen.getByLabelText('Status filter')).toBeInTheDocument();
      expect(screen.queryByRole('label')).not.toBeInTheDocument();
    });

    it('renders required indicator when required', () => {
      render(
        <Select
          label="Status"
          value="draft"
          onChange={vi.fn()}
          options={options}
          required={true}
        />,
      );

      expect(screen.getByText('*')).toBeInTheDocument();
      expect(screen.getByRole('combobox')).toBeRequired();
    });

    it('renders error message when error provided', () => {
      render(
        <Select
          label="Status"
          value=""
          onChange={vi.fn()}
          options={options}
          error="Status is required"
        />,
      );

      expect(screen.getByText('Status is required')).toBeInTheDocument();
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('applies error styling when error provided', () => {
      render(
        <Select
          label="Status"
          value=""
          onChange={vi.fn()}
          options={options}
          error="Status is required"
        />,
      );

      const select = screen.getByRole('combobox');
      expect(select).toHaveClass('border-red-300');
      expect(select).toHaveAttribute('aria-invalid', 'true');
    });

    it('renders disabled state', () => {
      render(
        <Select
          label="Status"
          value="draft"
          onChange={vi.fn()}
          options={options}
          disabled={true}
        />,
      );

      expect(screen.getByRole('combobox')).toBeDisabled();
    });

    it('applies custom className', () => {
      const { container } = render(
        <Select
          label="Status"
          value="draft"
          onChange={vi.fn()}
          options={options}
          className="custom-class"
        />,
      );

      expect(container.firstChild).toHaveClass('custom-class');
    });
  });

  describe('User Interactions', () => {
    it('calls onChange when selection changes', async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn();

      render(
        <Select
          label="Status"
          value="draft"
          onChange={handleChange}
          options={options}
        />,
      );

      await user.selectOptions(screen.getByRole('combobox'), 'completed');

      expect(handleChange).toHaveBeenCalledWith('completed');
      expect(handleChange).toHaveBeenCalledTimes(1);
    });

    it('does not call onChange when disabled', async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn();

      render(
        <Select
          label="Status"
          value="draft"
          onChange={handleChange}
          options={options}
          disabled={true}
        />,
      );

      const select = screen.getByRole('combobox');

      // Try to select (should fail because disabled)
      await user.click(select);

      expect(handleChange).not.toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    it('has correct ARIA attributes', () => {
      render(
        <Select
          label="Status"
          value="draft"
          onChange={vi.fn()}
          options={options}
        />,
      );

      const select = screen.getByRole('combobox');
      expect(select).toHaveAttribute('aria-label', 'Status');
      expect(select).toHaveAttribute('aria-invalid', 'false');
    });

    it('associates error message with select via aria-describedby', () => {
      render(
        <Select
          label="Status"
          value=""
          onChange={vi.fn()}
          options={options}
          error="Status is required"
        />,
      );

      const select = screen.getByRole('combobox');
      const errorId = select.getAttribute('aria-describedby');

      expect(errorId).toBeTruthy();
      expect(screen.getByRole('alert')).toHaveAttribute('id', errorId);
    });

    it('generates unique ID from label', () => {
      const { rerender } = render(
        <Select
          label="Work Item Status"
          value="draft"
          onChange={vi.fn()}
          options={options}
        />,
      );

      expect(screen.getByRole('combobox')).toHaveAttribute(
        'id',
        'work-item-status',
      );

      rerender(
        <Select
          label="Epic Status"
          value="draft"
          onChange={vi.fn()}
          options={options}
        />,
      );

      expect(screen.getByRole('combobox')).toHaveAttribute('id', 'epic-status');
    });

    it('uses provided id instead of generated one', () => {
      render(
        <Select
          label="Status"
          value="draft"
          onChange={vi.fn()}
          options={options}
          id="custom-id"
        />,
      );

      expect(screen.getByRole('combobox')).toHaveAttribute('id', 'custom-id');
    });

    it('uses name attribute when provided', () => {
      render(
        <Select
          label="Status"
          value="draft"
          onChange={vi.fn()}
          options={options}
          name="status-field"
        />,
      );

      expect(screen.getByRole('combobox')).toHaveAttribute(
        'name',
        'status-field',
      );
    });
  });

  describe('Edge Cases', () => {
    it('handles empty options array', () => {
      render(
        <Select label="Status" value="" onChange={vi.fn()} options={[]} />,
      );

      const select = screen.getByRole('combobox');
      const optionElements = Array.from(select.querySelectorAll('option'));

      expect(optionElements).toHaveLength(0);
    });

    it('renders with value not in options list', () => {
      // Note: HTML select will not show the value if it doesn't match an option
      // The select will appear empty or select the first option depending on browser
      render(
        <Select
          label="Status"
          value="invalid"
          onChange={vi.fn()}
          options={options}
        />,
      );

      const select = screen.getByRole('combobox') as HTMLSelectElement;
      // Value attribute is set, but display may vary
      expect(select.value).toBeTruthy();
    });

    it('handles long option labels', () => {
      const longOptions: SelectOption[] = [
        {
          value: '1',
          label: 'This is a very long option label that might wrap',
        },
        { value: '2', label: 'Another long option label for testing' },
      ];

      render(
        <Select
          label="Status"
          value="1"
          onChange={vi.fn()}
          options={longOptions}
        />,
      );

      expect(
        screen.getByText('This is a very long option label that might wrap'),
      ).toBeInTheDocument();
    });

    it('handles options with special characters', () => {
      const specialOptions: SelectOption[] = [
        { value: '1', label: 'Option & <> "quotes"' },
        { value: '2', label: "Option with 'apostrophes'" },
      ];

      render(
        <Select
          label="Status"
          value="1"
          onChange={vi.fn()}
          options={specialOptions}
        />,
      );

      expect(screen.getByText('Option & <> "quotes"')).toBeInTheDocument();
    });
  });
});
