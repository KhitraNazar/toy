import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Button, buttonVariants } from './button.js';

const variants = ['default', 'destructive', 'outline', 'secondary', 'ghost', 'link'] as const;
const sizes = ['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'] as const;

function classTokens(element: HTMLElement): string[] {
  return element.className.split(/\s+/).filter(Boolean);
}

function tokenSet(classes: string | string[]): string[] {
  const list = Array.isArray(classes) ? classes : classes.split(/\s+/);
  return [...new Set(list.filter(Boolean))].sort();
}

describe('Button', () => {
  it('renders a <button> with its children as the accessible name', () => {
    render(<Button>Add to cart</Button>);

    const button = screen.getByRole('button', { name: 'Add to cart' });
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveTextContent('Add to cart');
  });

  it('uses the default buttonVariants classes without any props', () => {
    render(<Button>Plain</Button>);

    const button = screen.getByRole('button', { name: 'Plain' });
    expect(tokenSet(classTokens(button))).toEqual(tokenSet(buttonVariants()));
  });

  describe('data attributes', () => {
    it('sets data-slot, data-variant and data-size to defaults', () => {
      render(<Button>Defaults</Button>);

      const button = screen.getByRole('button', { name: 'Defaults' });
      expect(button).toHaveAttribute('data-slot', 'button');
      expect(button).toHaveAttribute('data-variant', 'default');
      expect(button).toHaveAttribute('data-size', 'default');
    });

    it('reflects the chosen variant and size', () => {
      render(
        <Button variant="destructive" size="icon-sm" aria-label="Delete">
          X
        </Button>,
      );

      const button = screen.getByRole('button', { name: 'Delete' });
      expect(button).toHaveAttribute('data-slot', 'button');
      expect(button).toHaveAttribute('data-variant', 'destructive');
      expect(button).toHaveAttribute('data-size', 'icon-sm');
    });

    it('keeps data attributes on the asChild element', () => {
      render(
        <Button asChild variant="link" size="sm">
          <a href="/about">About</a>
        </Button>,
      );

      const link = screen.getByRole('link', { name: 'About' });
      expect(link).toHaveAttribute('data-slot', 'button');
      expect(link).toHaveAttribute('data-variant', 'link');
      expect(link).toHaveAttribute('data-size', 'sm');
    });
  });

  it('passes native button attributes through', () => {
    render(
      <Button type="submit" aria-label="Submit order" data-testid="submit">
        Go
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Submit order' });
    expect(button).toHaveAttribute('type', 'submit');
    expect(button).toHaveAttribute('data-testid', 'submit');
  });

  it('forwards ref to the DOM button', () => {
    const ref = createRef<HTMLButtonElement>();
    render(<Button ref={ref}>With ref</Button>);

    expect(ref.current).toBe(screen.getByRole('button', { name: 'With ref' }));
  });

  describe('clicks', () => {
    it('calls onClick when clicked', async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();
      render(<Button onClick={onClick}>Buy</Button>);

      await user.click(screen.getByRole('button', { name: 'Buy' }));

      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('does not call onClick when disabled', async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();
      render(
        <Button disabled onClick={onClick}>
          Buy
        </Button>,
      );

      const button = screen.getByRole('button', { name: 'Buy' });
      expect(button).toBeDisabled();

      await user.click(button);

      expect(onClick).not.toHaveBeenCalled();
    });
  });

  describe('variant', () => {
    it('produces a distinct className for every variant', () => {
      const classNames = variants.map((variant) => {
        const { unmount } = render(<Button variant={variant}>Variant</Button>);
        const className = screen.getByRole('button', { name: 'Variant' }).className;
        unmount();
        return className;
      });

      expect(new Set(classNames).size).toBe(variants.length);
    });

    it('uses the "default" variant when variant is omitted', () => {
      const { unmount } = render(<Button>Implicit</Button>);
      const implicit = screen.getByRole('button', { name: 'Implicit' }).className;
      unmount();

      render(<Button variant="default">Implicit</Button>);
      const explicit = screen.getByRole('button', { name: 'Implicit' }).className;

      expect(implicit).toBe(explicit);
    });
  });

  describe('size', () => {
    it('produces a distinct className for every size', () => {
      const classNames = sizes.map((size) => {
        const { unmount } = render(
          <Button size={size} aria-label="Sized">
            S
          </Button>,
        );
        const className = screen.getByRole('button', { name: 'Sized' }).className;
        unmount();
        return className;
      });

      expect(new Set(classNames).size).toBe(sizes.length);
    });

    it('uses the "default" size when size is omitted', () => {
      const { unmount } = render(<Button>Implicit</Button>);
      const implicit = screen.getByRole('button', { name: 'Implicit' }).className;
      unmount();

      render(<Button size="default">Implicit</Button>);
      const explicit = screen.getByRole('button', { name: 'Implicit' }).className;

      expect(implicit).toBe(explicit);
    });
  });

  describe('className', () => {
    it('merges a custom className with the base classes instead of replacing them', () => {
      const { unmount } = render(<Button variant="outline">Base</Button>);
      const baseTokens = classTokens(screen.getByRole('button', { name: 'Base' }));
      unmount();

      render(
        <Button variant="outline" className="custom-class">
          Base
        </Button>,
      );
      const merged = screen.getByRole('button', { name: 'Base' });

      expect(merged).toHaveClass('custom-class');
      expect(merged).toHaveClass(...baseTokens);
    });
  });

  describe('asChild', () => {
    it('renders the child element with button classes instead of a <button>', () => {
      const { unmount } = render(
        <Button variant="secondary" size="lg">
          Catalog
        </Button>,
      );
      const buttonTokens = classTokens(screen.getByRole('button', { name: 'Catalog' }));
      unmount();

      render(
        <Button asChild variant="secondary" size="lg">
          <a href="/catalog">Catalog</a>
        </Button>,
      );

      const link = screen.getByRole('link', { name: 'Catalog' });
      expect(link.tagName).toBe('A');
      expect(link).toHaveAttribute('href', '/catalog');
      expect(link).toHaveClass(...buttonTokens);
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('merges the child own className with button classes', () => {
      render(
        <Button asChild>
          <a href="/sale" className="child-class">
            Sale
          </a>
        </Button>,
      );

      const link = screen.getByRole('link', { name: 'Sale' });
      expect(tokenSet(classTokens(link))).toEqual(
        tokenSet([...buttonVariants().split(/\s+/), 'child-class']),
      );
    });
  });
});
