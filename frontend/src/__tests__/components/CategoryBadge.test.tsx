import { render, screen } from '@testing-library/react';
import { CategoryBadge } from '@/components/CategoryBadge';

describe('CategoryBadge', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render the category code as text', () => {
    // GIVEN / WHEN
    render(<CategoryBadge code="BEB" />);

    // THEN
    expect(screen.getByText('BEB')).toBeInTheDocument();
  });

  it('should use a different class for a known code than for an unknown code', () => {
    // GIVEN / WHEN
    render(
      <>
        <CategoryBadge code="BEB" />
        <CategoryBadge code="ZZZ" />
      </>,
    );

    // THEN
    expect(screen.getByText('BEB').className).not.toBe(screen.getByText('ZZZ').className);
  });

  it('should use different classes for different known categories', () => {
    // GIVEN / WHEN
    render(
      <>
        <CategoryBadge code="BEB" />
        <CategoryBadge code="LAC" />
      </>,
    );

    // THEN
    expect(screen.getByText('BEB').className).not.toBe(screen.getByText('LAC').className);
  });

  it('should match known codes case-insensitively but keep the original text', () => {
    // GIVEN / WHEN
    render(
      <>
        <CategoryBadge code="beb" />
        <CategoryBadge code="BEB" />
      </>,
    );

    // THEN
    expect(screen.getByText('beb').className).toBe(screen.getByText('BEB').className);
  });

  it('should give two unknown codes the same fallback class', () => {
    // GIVEN / WHEN
    render(
      <>
        <CategoryBadge code="XXX" />
        <CategoryBadge code="YYY" />
      </>,
    );

    // THEN
    expect(screen.getByText('XXX').className).toBe(screen.getByText('YYY').className);
  });
});
