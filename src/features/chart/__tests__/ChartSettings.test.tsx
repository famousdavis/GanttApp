// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ChartSettings } from '../ChartSettings';
import { ThemeProvider } from '../../../context/ThemeContext';
import { DEFAULT_CHART_COLORS, DEFAULT_DISPLAY_SETTINGS } from '../../../shared/utils/colors';

function renderWithTheme(ui: React.ReactElement) {
  return render(<ThemeProvider>{ui}</ThemeProvider>);
}

describe('ChartSettings', () => {
  const defaultProps = {
    showColorSettings: false,
    setShowColorSettings: vi.fn(),
    showTodayLine: false,
    setShowTodayLine: vi.fn(),
    todayDateOverride: '',
    setTodayDateOverride: vi.fn(),
    statusDateOutOfRange: false,
    showFinishDateLine: false,
    setShowFinishDateLine: vi.fn(),
    projectFinishDate: '',
    setProjectFinishDate: vi.fn(),
    hasMostLikelyReleases: false,
    showMostLikelyLine: false,
    setShowMostLikelyLine: vi.fn(),
    showMonths: false,
    setShowMonths: vi.fn(),
    displaySettings: DEFAULT_DISPLAY_SETTINGS,
    setDisplaySettings: vi.fn(),
    chartColors: DEFAULT_CHART_COLORS,
    onColorsChange: vi.fn(),
    activePreset: 'Default',
    preparedBy: '',
    setPreparedBy: vi.fn(),
    showPreparedBy: false,
    setShowPreparedBy: vi.fn()
  };

  it('renders the Chart Settings header', () => {
    renderWithTheme(<ChartSettings {...defaultProps} />);

    expect(screen.getByText(/Chart Settings/)).toBeInTheDocument();
  });

  it('shows collapsed state with down arrow', () => {
    renderWithTheme(<ChartSettings {...defaultProps} showColorSettings={false} />);

    expect(screen.getByText(/▼/)).toBeInTheDocument();
  });

  it('shows expanded state with up arrow', () => {
    renderWithTheme(<ChartSettings {...defaultProps} showColorSettings={true} />);

    expect(screen.getByText(/▲/)).toBeInTheDocument();
  });

  it('calls setShowColorSettings when header is clicked', () => {
    const setShow = vi.fn();
    renderWithTheme(
      <ChartSettings {...defaultProps} showColorSettings={false} setShowColorSettings={setShow} />
    );

    fireEvent.click(screen.getByText(/Chart Settings/));
    expect(setShow).toHaveBeenCalledWith(true);
  });

  it('shows toggle checkboxes when expanded', () => {
    renderWithTheme(
      <ChartSettings {...defaultProps} showColorSettings={true} />
    );

    expect(screen.getByText(/Show Today.*Date/)).toBeInTheDocument();
    expect(screen.getByText('Show Prepared By')).toBeInTheDocument();
  });

  it('shows Show Finish Date checkbox when project has finish date', () => {
    renderWithTheme(
      <ChartSettings {...defaultProps} showColorSettings={true} projectFinishDate="2027-08-31" />
    );

    expect(screen.getByText('Show Finish Date')).toBeInTheDocument();
  });

  // v0.38.0: it used to be hidden here, so nothing in Chart Settings showed a new user where a finish date is set.
  it('shows Show Finish Date and its date field even when the project has no finish date', () => {
    renderWithTheme(
      <ChartSettings {...defaultProps} showColorSettings={true} projectFinishDate="" />
    );

    expect(screen.getByText('Show Finish Date')).toBeInTheDocument();
    expect(screen.getByLabelText(/Project finish date/)).toHaveValue('');
  });

  it('calls setShowTodayLine when checkbox is toggled', () => {
    const setTodayLine = vi.fn();
    renderWithTheme(
      <ChartSettings {...defaultProps} showColorSettings={true} setShowTodayLine={setTodayLine} />
    );

    // Find the label containing "Show Today's Date" and click its checkbox
    const label = screen.getByText(/Show Today.*Date/).closest('label');
    const checkbox = label?.querySelector('input[type="checkbox"]') as HTMLInputElement;
    fireEvent.click(checkbox);
    expect(setTodayLine).toHaveBeenCalled();
  });

  it('renders Prepared By text input when expanded', () => {
    renderWithTheme(
      <ChartSettings {...defaultProps} showColorSettings={true} preparedBy="William" />
    );

    expect(screen.getByDisplayValue('William')).toBeInTheDocument();
  });

  it('calls setPreparedBy when text input changes', () => {
    const setPrepared = vi.fn();
    renderWithTheme(
      <ChartSettings {...defaultProps} showColorSettings={true} setPreparedBy={setPrepared} />
    );

    const input = screen.getByPlaceholderText('Enter your name');
    fireEvent.change(input, { target: { value: 'Jane' } });
    // v0.27.0 (Pass 4, A3): useBufferedField commits on blur, not on change.
    fireEvent.blur(input);
    expect(setPrepared).toHaveBeenCalledWith('Jane');
  });

  // v0.38.0 — the project finish date, editable beside Show Finish Date
  describe('project finish date (v0.38.0)', () => {
    const field = () => screen.getByLabelText(/Project finish date/);
    /** A date input reports a half-typed date as '' and flags it with validity.badInput; jsdom never sets the flag. */
    const typeHalfDate = () => {
      Object.defineProperty(field(), 'validity', { value: { badInput: true }, configurable: true });
      fireEvent.change(field(), { target: { value: '' } });
    };

    it('is a 2000–2050 date field showing the project\'s finish date', () => {
      renderWithTheme(<ChartSettings {...defaultProps} showColorSettings={true} projectFinishDate="2027-08-31" />);
      expect(field()).toHaveAttribute('type', 'date');
      expect(field()).toHaveAttribute('min', '2000-01-01');
      expect(field()).toHaveAttribute('max', '2050-12-31');
      expect(field()).toHaveValue('2027-08-31');
    });

    it('saves a valid date when the field is left', () => {
      const set = vi.fn();
      renderWithTheme(<ChartSettings {...defaultProps} showColorSettings={true} setProjectFinishDate={set} />);
      fireEvent.change(field(), { target: { value: '2027-09-30' } });
      expect(set).not.toHaveBeenCalled();
      fireEvent.blur(field());
      expect(set).toHaveBeenCalledWith('2027-09-30');
    });

    it('clears the finish date when the field is emptied', () => {
      const set = vi.fn();
      renderWithTheme(
        <ChartSettings {...defaultProps} showColorSettings={true} projectFinishDate="2027-08-31" setProjectFinishDate={set} />
      );
      fireEvent.change(field(), { target: { value: '' } });
      fireEvent.blur(field());
      expect(set).toHaveBeenCalledWith('');
    });

    it('keeps the saved date when a half-typed date is left, and says so', () => {
      const set = vi.fn();
      renderWithTheme(
        <ChartSettings {...defaultProps} showColorSettings={true} projectFinishDate="2027-08-31" setProjectFinishDate={set} />
      );
      typeHalfDate();
      fireEvent.blur(field());
      expect(set).not.toHaveBeenCalled();
      expect(screen.getByText(/Please enter a complete date\. The saved date is unchanged\./)).toBeInTheDocument();
      expect(field()).toHaveAttribute('aria-invalid', 'true');
    });

    it('keeps the saved date when the year is outside 2000–2050', () => {
      const set = vi.fn();
      renderWithTheme(
        <ChartSettings {...defaultProps} showColorSettings={true} projectFinishDate="2027-08-31" setProjectFinishDate={set} />
      );
      fireEvent.change(field(), { target: { value: '1999-12-31' } });
      fireEvent.blur(field());
      expect(set).not.toHaveBeenCalled();
      expect(screen.getByText(/Date must be between 2000 and 2050/)).toBeInTheDocument();
    });

    it('does not save when the date is unchanged', () => {
      const set = vi.fn();
      renderWithTheme(
        <ChartSettings {...defaultProps} showColorSettings={true} projectFinishDate="2027-08-31" setProjectFinishDate={set} />
      );
      fireEvent.focus(field());
      fireEvent.blur(field());
      expect(set).not.toHaveBeenCalled();
    });

    it('ticks Show Finish Date when a first finish date is entered', () => {
      const tick = vi.fn();
      renderWithTheme(
        <ChartSettings {...defaultProps} showColorSettings={true} showFinishDateLine={false} setShowFinishDateLine={tick} />
      );
      fireEvent.change(field(), { target: { value: '2027-09-30' } });
      fireEvent.blur(field());
      expect(tick).toHaveBeenCalledWith(true);
    });

    it('leaves Show Finish Date alone when changing or clearing an existing date', () => {
      const tick = vi.fn();
      const { unmount } = renderWithTheme(
        <ChartSettings {...defaultProps} showColorSettings={true} projectFinishDate="2027-08-31" showFinishDateLine={false} setShowFinishDateLine={tick} />
      );
      fireEvent.change(field(), { target: { value: '2027-09-30' } });
      fireEvent.blur(field());
      unmount();
      renderWithTheme(
        <ChartSettings {...defaultProps} showColorSettings={true} projectFinishDate="2027-08-31" showFinishDateLine={false} setShowFinishDateLine={tick} />
      );
      fireEvent.change(field(), { target: { value: '' } });
      fireEvent.blur(field());
      expect(tick).not.toHaveBeenCalled();
    });

    it('warns, without blocking, when the date falls outside the project\'s work week', () => {
      renderWithTheme(
        <ChartSettings {...defaultProps} showColorSettings={true} projectFinishDate="2027-08-28" workDays={[1, 2, 3, 4, 5]} />
      );
      expect(screen.getByText(/Project finish date: Falls on Saturday/)).toBeInTheDocument();
    });

    it('drops the half-typed message when the saved date changes elsewhere', () => {
      const { rerender } = renderWithTheme(
        <ChartSettings {...defaultProps} showColorSettings={true} projectFinishDate="2027-08-31" />
      );
      typeHalfDate();
      fireEvent.blur(field());
      expect(screen.getByText(/Please enter a complete date/)).toBeInTheDocument();
      rerender(
        <ThemeProvider>
          <ChartSettings {...defaultProps} showColorSettings={true} projectFinishDate="2027-10-15" />
        </ThemeProvider>
      );
      expect(screen.queryByText(/Please enter a complete date/)).not.toBeInTheDocument();
      expect(field()).toHaveValue('2027-10-15');
    });
  });

  // v0.28.0 — status date input
  describe('status date (v0.28.0)', () => {
    const statusDateInput = () => screen.getByLabelText(/Status date/i);

    it('renders the status date input next to the today-line toggle', () => {
      renderWithTheme(<ChartSettings {...defaultProps} showColorSettings={true} />);

      expect(statusDateInput()).toBeInTheDocument();
      expect(statusDateInput()).toHaveAttribute('type', 'date');
      expect(statusDateInput()).toHaveAttribute('min', '2000-01-01');
      expect(statusDateInput()).toHaveAttribute('max', '2050-12-31');
    });

    it('shows the current override as its value', () => {
      renderWithTheme(
        <ChartSettings {...defaultProps} showColorSettings={true} todayDateOverride="2026-08-19" />
      );

      expect(statusDateInput()).toHaveValue('2026-08-19');
    });

    it('commits a valid date on blur', () => {
      const setOverride = vi.fn();
      renderWithTheme(
        <ChartSettings {...defaultProps} showColorSettings={true} setTodayDateOverride={setOverride} />
      );

      fireEvent.change(statusDateInput(), { target: { value: '2026-08-19' } });
      fireEvent.blur(statusDateInput());
      expect(setOverride).toHaveBeenCalledWith('2026-08-19');
    });

    it('commits an empty value to clear the override', () => {
      const setOverride = vi.fn();
      renderWithTheme(
        <ChartSettings
          {...defaultProps}
          showColorSettings={true}
          todayDateOverride="2026-08-19"
          setTodayDateOverride={setOverride}
        />
      );

      fireEvent.change(statusDateInput(), { target: { value: '' } });
      fireEvent.blur(statusDateInput());
      expect(setOverride).toHaveBeenCalledWith('');
    });

    it('clears rather than storing an out-of-range date', () => {
      const setOverride = vi.fn();
      renderWithTheme(
        <ChartSettings {...defaultProps} showColorSettings={true} setTodayDateOverride={setOverride} />
      );

      fireEvent.change(statusDateInput(), { target: { value: '1999-01-01' } });
      fireEvent.blur(statusDateInput());
      expect(setOverride).toHaveBeenCalledWith('');
    });

    it('warns while the typed date is not a usable date', () => {
      renderWithTheme(<ChartSettings {...defaultProps} showColorSettings={true} />);

      fireEvent.change(statusDateInput(), { target: { value: '1999-01-01' } });
      expect(screen.getByText(/between 2000-01-01 and 2050-12-31/)).toBeInTheDocument();
    });

    it('shows no warning for a valid date', () => {
      renderWithTheme(<ChartSettings {...defaultProps} showColorSettings={true} />);

      fireEvent.change(statusDateInput(), { target: { value: '2026-08-19' } });
      expect(screen.queryByText(/between 2000-01-01 and 2050-12-31/)).not.toBeInTheDocument();
    });

    it('warns when the status date falls outside the chart range', () => {
      renderWithTheme(
        <ChartSettings
          {...defaultProps}
          showColorSettings={true}
          todayDateOverride="2030-01-01"
          statusDateOutOfRange={true}
        />
      );

      expect(screen.getByText(/outside the chart's date range/)).toBeInTheDocument();
    });

    it('shows no range warning when the status date is inside the chart range', () => {
      renderWithTheme(
        <ChartSettings {...defaultProps} showColorSettings={true} todayDateOverride="2026-08-19" />
      );

      expect(screen.queryByText(/outside the chart's date range/)).not.toBeInTheDocument();
    });
  });

  it('renders color presets when expanded', () => {
    renderWithTheme(
      <ChartSettings {...defaultProps} showColorSettings={true} />
    );

    expect(screen.getByText('Color Presets')).toBeInTheDocument();
    expect(screen.getByText('Default')).toBeInTheDocument();
    expect(screen.getByText('Professional')).toBeInTheDocument();
    expect(screen.getByText('Ocean')).toBeInTheDocument();
  });

  it('calls onColorsChange when a preset is clicked', () => {
    const onColors = vi.fn();
    renderWithTheme(
      <ChartSettings {...defaultProps} showColorSettings={true} onColorsChange={onColors} />
    );

    fireEvent.click(screen.getByText('Forest'));
    expect(onColors).toHaveBeenCalled();
    expect(onColors.mock.calls[0][1]).toBe('Forest');
  });

  it('does not render settings panel when collapsed', () => {
    renderWithTheme(<ChartSettings {...defaultProps} showColorSettings={false} />);

    expect(screen.queryByText('Color Presets')).not.toBeInTheDocument();
    expect(screen.queryByText(/Show Today.*Date/)).not.toBeInTheDocument();
  });

  it('shows Show Most Likely Finish checkbox when releases have ML dates', () => {
    renderWithTheme(
      <ChartSettings {...defaultProps} showColorSettings={true} hasMostLikelyReleases={true} />
    );

    expect(screen.getByText('Show Most Likely Finish')).toBeInTheDocument();
  });

  it('hides Show Most Likely Finish checkbox when no releases have ML dates', () => {
    renderWithTheme(
      <ChartSettings {...defaultProps} showColorSettings={true} hasMostLikelyReleases={false} />
    );

    expect(screen.queryByText('Show Most Likely Finish')).not.toBeInTheDocument();
  });

  it('calls setShowMostLikelyLine when ML checkbox is toggled', () => {
    const setMl = vi.fn();
    renderWithTheme(
      <ChartSettings
        {...defaultProps}
        showColorSettings={true}
        hasMostLikelyReleases={true}
        setShowMostLikelyLine={setMl}
      />
    );

    const label = screen.getByText('Show Most Likely Finish').closest('label');
    const checkbox = label?.querySelector('input[type="checkbox"]') as HTMLInputElement;
    fireEvent.click(checkbox);
    expect(setMl).toHaveBeenCalled();
  });

  it('shows Most Likely color picker when toggle is on', () => {
    renderWithTheme(
      <ChartSettings
        {...defaultProps}
        showColorSettings={true}
        showMostLikelyLine={true}
        hasMostLikelyReleases={true}
      />
    );

    expect(screen.getByText('Most Likely')).toBeInTheDocument();
  });

  it('hides Most Likely color picker when toggle is off', () => {
    renderWithTheme(
      <ChartSettings
        {...defaultProps}
        showColorSettings={true}
        showMostLikelyLine={false}
        hasMostLikelyReleases={true}
      />
    );

    expect(screen.queryByText('Most Likely')).not.toBeInTheDocument();
  });

  it('shows Completed color picker when expanded', () => {
    renderWithTheme(
      <ChartSettings {...defaultProps} showColorSettings={true} />
    );

    expect(screen.getByText('Completed')).toBeInTheDocument();
  });
});
