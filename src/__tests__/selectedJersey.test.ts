import { beforeEach, describe, expect, it } from 'vitest';
import { PRODUCTS } from '../data/catalog';
import { CUSTOMIZABLE, canCustomize, defaultCustomizable, useSelectedJersey } from '../stores/selectedJersey';

describe('selected jersey', () => {
  beforeEach(() => useSelectedJersey.setState({ slug: null }));

  it('remembers a picked jersey that can be customized', () => {
    const pick = CUSTOMIZABLE.find((p) => p.id !== defaultCustomizable().id)!;
    useSelectedJersey.getState().select(pick);
    expect(useSelectedJersey.getState().slug).toBe(pick.slug);
  });

  it('ignores products the customizer cannot show', () => {
    const other = PRODUCTS.find((p) => !canCustomize(p));
    if (!other) return;
    useSelectedJersey.getState().select(other);
    expect(useSelectedJersey.getState().slug).toBeNull();
  });
});
