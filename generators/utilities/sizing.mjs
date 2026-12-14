import { classes } from '../tokens/scales.mjs';

export const WIDTHS = [
  ['w-0', 'width:0'],
  ['w-25', 'width:25%'],
  ['w-33', 'width:33.333333%'],
  ['w-50', 'width:50%'],
  ['w-66', 'width:66.666667%'],
  ['w-75', 'width:75%'],
  ['w-100', 'width:100%'],
  ['w-full', 'width:100%'],
  ['w-auto', 'width:auto'],
  ['w-screen', 'width:100vw;max-width:100%'],
  ['w-svw', 'width:100vw;width:100svw;max-width:100%'],
  ['w-dvw', 'width:100vw;width:100dvw;max-width:100%'],
  ['w-min', 'width:min-content'],
  ['w-max', 'width:max-content'],
  ['w-fit', 'width:fit-content'],
];

export const HEIGHTS = [
  ['h-0', 'height:0'],
  ['h-25', 'height:25%'],
  ['h-50', 'height:50%'],
  ['h-75', 'height:75%'],
  ['h-100', 'height:100%'],
  ['h-full', 'height:100%'],
  ['h-auto', 'height:auto'],
  ['h-screen', 'height:100vh;height:100dvh'],
  ['h-svh', 'height:100vh;height:100svh'],
  ['h-dvh', 'height:100vh;height:100dvh'],
  ['h-min', 'height:min-content'],
  ['h-max', 'height:max-content'],
  ['h-fit', 'height:fit-content'],
];

export const MIN_WIDTHS = [
  ['min-w-0', 'min-width:0'],
  ['min-w-full', 'min-width:100%'],
  ['min-w-min', 'min-width:min-content'],
  ['min-w-max', 'min-width:max-content'],
  ['min-w-fit', 'min-width:fit-content'],
];

export const MAX_WIDTHS = [
  ['max-w-none', 'max-width:none'],
  ['max-w-0', 'max-width:0'],
  ['max-w-xs', 'max-width:20rem'],
  ['max-w-sm', 'max-width:24rem'],
  ['max-w-md', 'max-width:28rem'],
  ['max-w-lg', 'max-width:32rem'],
  ['max-w-xl', 'max-width:36rem'],
  ['max-w-2xl', 'max-width:42rem'],
  ['max-w-3xl', 'max-width:48rem'],
  ['max-w-4xl', 'max-width:56rem'],
  ['max-w-5xl', 'max-width:64rem'],
  ['max-w-6xl', 'max-width:72rem'],
  ['max-w-7xl', 'max-width:80rem'],
  ['max-w-full', 'max-width:100%'],
  ['max-w-prose', 'max-width:var(--inj-measure,65ch)'],
  ['max-w-screen', 'max-width:100vw'],
  ['max-w-screen-sm', 'max-width:640px'],
  ['max-w-screen-md', 'max-width:768px'],
  ['max-w-screen-lg', 'max-width:1024px'],
  ['max-w-screen-xl', 'max-width:1280px'],
  ['max-w-screen-2xl', 'max-width:1536px'],
  ['max-w-min', 'max-width:min-content'],
  ['max-w-max', 'max-width:max-content'],
  ['max-w-fit', 'max-width:fit-content'],
];

export const MIN_HEIGHTS = [
  ['min-h-0', 'min-height:0'],
  ['min-h-full', 'min-height:100%'],
  ['min-h-screen', 'min-height:100vh;min-height:100svh'],
  ['min-h-svh', 'min-height:100vh;min-height:100svh'],
  ['min-h-dvh', 'min-height:100vh;min-height:100dvh'],
  ['min-h-min', 'min-height:min-content'],
  ['min-h-max', 'min-height:max-content'],
  ['min-h-fit', 'min-height:fit-content'],
];

export const MAX_HEIGHTS = [
  ['max-h-none', 'max-height:none'],
  ['max-h-0', 'max-height:0'],
  ['max-h-full', 'max-height:100%'],
  ['max-h-screen', 'max-height:100vh;max-height:100dvh'],
  ['max-h-svh', 'max-height:100vh;max-height:100svh'],
  ['max-h-dvh', 'max-height:100vh;max-height:100dvh'],
  ['max-h-min', 'max-height:min-content'],
  ['max-h-max', 'max-height:max-content'],
  ['max-h-fit', 'max-height:fit-content'],
];

export const SIZES = [
  ['size-0', 'width:0;height:0'],
  ['size-px', 'width:1px;height:1px'],
  ['size-1', 'width:0.25rem;height:0.25rem'],
  ['size-2', 'width:0.5rem;height:0.5rem'],
  ['size-3', 'width:0.75rem;height:0.75rem'],
  ['size-4', 'width:1rem;height:1rem'],
  ['size-5', 'width:1.25rem;height:1.25rem'],
  ['size-6', 'width:1.5rem;height:1.5rem'],
  ['size-8', 'width:2rem;height:2rem'],
  ['size-10', 'width:2.5rem;height:2.5rem'],
  ['size-12', 'width:3rem;height:3rem'],
  ['size-16', 'width:4rem;height:4rem'],
  ['size-20', 'width:5rem;height:5rem'],
  ['size-24', 'width:6rem;height:6rem'],
];

export function generateSizingUtilities() {
  return [
    classes('inj-', WIDTHS),
    classes('inj-', HEIGHTS),
    classes('inj-', MIN_WIDTHS),
    classes('inj-', MAX_WIDTHS),
    classes('inj-', MIN_HEIGHTS),
    classes('inj-', MAX_HEIGHTS),
    classes('inj-', SIZES),
  ];
}
