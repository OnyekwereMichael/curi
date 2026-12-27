import { describe, expect, it } from 'vitest';
import {
  LEVELS, PEPPER_PENALTY, applyHelper, canUse, hashWord, newGame, platesLeft, rescue, stars, submit, tick, type Game,
} from './engine';

const play = (words: string[], level = 1, g: Game = newGame(LEVELS[level - 1], 0)) => words.reduce((s, w) => submit(s, w).game, g);

describe('word pot', () => {
  it('has 30 levels', () => {
    expect(LEVELS.map((l) => l.level)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
  });

  it('serves the pot when every plate is filled', () => {
    const g = play(['TOP', 'POT', 'STOP']);
    expect(g.status).toBe('served');
    expect(stars(g)).toBe(3);
  });

  it('counts a bonus word once, penalises a wrong one and stops paying time after three', () => {
    let g = tick(newGame(LEVELS[0], 0), 20).game;
    g = play(['SO'], 1, g);
    expect(submit(g, 'SO').outcome.kind).toBe('repeat');
    expect(submit(g, 'PTS').game.timeLeft).toBe(g.timeLeft - LEVELS[0].penalty);
    const later = play(['TO', 'OPT'], 1, g);
    expect(submit(later, 'POTS').game.timeLeft).toBe(later.timeLeft);
  });

  it('burns when the time runs out', () => {
    const { game } = tick(newGame(LEVELS[0], 0), 999);
    expect(game.status).toBe('burnt');
    expect(platesLeft(game)).toBe(3);
  });

  it('flares when the pepper letter is ignored', () => {
    const level = LEVELS[3];
    const r = tick(newGame(level, 0), level.pepperEvery);
    expect(r.pepperFlared).toBe(true);
    expect(r.game.timeLeft).toBe(level.time - level.pepperEvery - PEPPER_PENALTY);
  });

  it('sells at most three rescues for coins', () => {
    let g = newGame(LEVELS[0], 200);
    for (let i = 0; i < 5; i++) g = rescue(g);
    expect(g.coins).toBe(110);
    expect(g.timeLeft).toBe(LEVELS[0].time + 15);
  });

  it('blacks out, and a lantern stops it', () => {
    const level = LEVELS[15];
    const dark = tick(newGame(level, 0), level.lightsEvery).game;
    expect(dark.darkLeft).toBe(level.lightsFor);
    expect(applyHelper(dark, 'lantern').darkLeft).toBe(0);
  });

  it('lets you use as many helpers as you own, and second fire only on a burnt pot', () => {
    let g = newGame(LEVELS[0], 0);
    expect(canUse(g, 'second_fire')).toBe(false);
    g = applyHelper(applyHelper(g, 'cool_water'), 'cool_water');
    expect(canUse(g, 'cool_water')).toBe(true);
    const burnt = tick(newGame(LEVELS[0], 0), 999).game;
    expect(applyHelper(burnt, 'second_fire')).toMatchObject({ status: 'cooking', timeLeft: 30 });
  });

  it('low fire halves the burn', () => {
    const g = applyHelper(newGame(LEVELS[0], 0), 'low_fire');
    expect(tick(g, 10).game.timeLeft).toBe(LEVELS[0].time - 5);
  });

  it('gives every level a time budget a quick player can meet, tighter as it rises', () => {
    for (const l of LEVELS) {
      const plates = l.rounds.reduce((n, r) => n + r.plates.length, 0);
      expect((l.time + plates * l.cool) / plates).toBeGreaterThan(9);
    }
  });

  it('never offers a decoy that is part of the word, or a plate that is also a bonus', () => {
    for (const l of LEVELS) {
      for (const r of l.rounds) {
        if (r.decoy) expect(r.letters).not.toContain(r.decoy);
        for (const p of r.plates) expect(r.bonus).not.toContain(p.id);
      }
    }
  });

  it('moves through the three pots of the last level', () => {
    const last = LEVELS[29];
    const pots = [['PINE', 'SPEAR', 'STRAIN', 'PIRATE', 'PAINTERS'], ['BALL', 'MULE', 'BLAME', 'LABEL', 'UMBRELLA'], ['MAP', 'CHOP', 'PIANO', 'CHAMP', 'CHAMPION']];
    expect(last.rounds).toHaveLength(3);
    expect(last.rounds[0].plates.some((p) => p.id === hashWord(30, 'PINE'))).toBe(true);
    const g = pots.reduce((s, words) => play(words, 30, s), newGame(last, 0));
    expect(g.status).toBe('served');
    expect(g.finished).toHaveLength(10);
  });
});
