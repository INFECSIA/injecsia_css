export const LAYERS = [
  'injecsia.reset',
  'injecsia.tokens',
  'injecsia.base',
  'injecsia.elements',
  'injecsia.attributes',
  'injecsia.states',
  'injecsia.layout',
  'injecsia.components',
  'injecsia.animations',
  'injecsia.utilities',
  'injecsia.themes',
];

export const LAYER_STATEMENT = `@layer ${LAYERS.join(', ')};`;
