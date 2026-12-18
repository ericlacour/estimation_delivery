import { p85Marks } from './deadline-simulation';

describe('p85Marks (« Simulation échéance », choix du PO du 2026-12-18)', () => {
  it('ne pose qu’un repère quand les deux P85 sont égaux', () => {
    expect(p85Marks({ p85: 6, text: '6' }, { p85: 6, text: '6' })).toEqual([
      {
        kind: 'both',
        text: 'P85 MC et Gauss · 6',
        left: 'calc(12px + (100% - 24px) * 0.2222222222222222)',
      },
    ]);
  });

  it('réunit deux P85 proches en un repère posé entre les deux', () => {
    const [mark, ...rest] = p85Marks({ p85: 9, text: '9' }, { p85: 6, text: '6' });
    expect(rest).toEqual([]);
    expect(mark.text).toBe('P85 · MC 9 · Gauss 6');
    expect(mark.left).toBe('calc(12px + (100% - 24px) * 0.3055555555555556)');
  });

  it('pose deux repères éloignés, chacun à sa place', () => {
    expect(p85Marks({ p85: 15, text: '15' }, { p85: 6, text: '6' }).map((m) => m.text)).toEqual([
      'P85 MC · 15',
      'P85 Gauss · 6',
    ]);
  });

  it('pose au bord de la piste un P85 hors de la réglette, avec son vrai chiffre', () => {
    const [mark] = p85Marks({ p85: 200, text: 'plus de 200' }, { p85: 42, text: '42' });
    expect(mark.text).toBe('P85 · MC plus de 200 · Gauss 42');
    expect(mark.left).toBe('calc(12px + (100% - 24px) * 1)');
  });
});
