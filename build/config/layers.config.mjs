export const LAYERS = [
  'reset',
  'tokens',
  'base',
  'elements',
  'attributes',
  'states',
  'layout',
  'components',
  'animations',
  'utilities',
  'themes',
];

export const LAYER_STATEMENT = [
  '@layer injecsia.reset,',
  '       injecsia.tokens,',
  '       injecsia.base,',
  '       injecsia.elements,',
  '       injecsia.attributes,',
  '       injecsia.states,',
  '       injecsia.layout,',
  '       injecsia.components,',
  '       injecsia.animations,',
  '       injecsia.utilities,',
  '       injecsia.themes;',
].join('\n');
