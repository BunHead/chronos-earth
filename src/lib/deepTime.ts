export const stages = [
  [0, '4.6 Ga', 'Sun & dust disc', '#ffbf54'],
  [8, '4.54 Ga', 'Accretion', '#bb7759'],
  [16, '4.5 Ga', 'Theia impact & Moon formation', '#f6a85a'],
  [24, '4.49 Ga', 'Molten Earth', '#ff5721'],
  [32, '4.45 Ga', 'Bombardment', '#986756'],
  [40, '4.4 Ga', 'Early oceans', '#328ade'],
  [49, '3.5 Ga', 'First life', '#49b9a4'],
] as const;

export const duration = 60;
export function stageAt(seconds: number) {
  return stages.filter(([start]) => seconds >= start).length - 1;
}
