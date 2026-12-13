import { createContext } from 'react';
import type { MotionValue } from 'framer-motion';

/** Where the viewer is pointing, as small x/y offsets (SVG units) the characters' pupils follow. */
export const GazeContext = createContext<{ x: MotionValue<number>; y: MotionValue<number> } | null>(null);

/** Lets a tapped character ask the player to show a speech bubble above it. */
export const SayContext = createContext<((text: string, from: Element) => void) | null>(null);
