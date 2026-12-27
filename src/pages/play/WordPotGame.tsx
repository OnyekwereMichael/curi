import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Coins, Flame, Gem, Mic, MicOff, Pause, Play, Plus, Shuffle, Star, Timer, Volume2, VolumeX, X } from 'lucide-react';
import { PotWheel, type Tile } from '../../components/wordpot/PotWheel';
import type { Effect } from '../../components/wordpot/HelperFx';
import { Confetti } from '../../components/home/Confetti';
import { useToast } from '../../components/ui/Toast';
import { setWalletCache } from '../../hooks/useWallet';
import { arcade } from '../../lib/arcadeSound';
import { usePrefersReducedMotion } from '../../lib/useReducedMotionPref';
import { getGameVoicePref, getSoundsHapticsPref, setGameVoicePref } from '../../services/localPrefs';
import { buyPotItem, spendPotItem, type PotItem, type PotState } from '../../services/wordPot';
import { hush, shout } from '../../lib/wordPot/voice';
import {
  COIN_PRICE, PEPPER_PENALTY, RESCUE_COST, RESCUE_LIMIT, RESCUE_SECONDS,
  applyHelper, canUse, decodeMeaning, fanned, newGame, platesLeft, potOf, rescue, stars, submit, tick, titleFor,
  type Game, type Helper, type Level,
} from '../../lib/wordPot/engine';
import './wordpot.css';

interface Props {
  level: Level;
  coins: number;
  /** Null when the server can't be reached: the level still plays, without gem helpers. */
  pot: PotState | null;
  off: string[];
  /** Helpers bought with coins. */
  bag: Record<string, number>;
  onCoinBuy: (key: string, coinsLeft: number) => void;
  onBagUse: (key: string) => void;
  onPot: (p: PotState) => void;
  onFinish: (game: Game) => void;
  onExit: (coins: number) => void;
  onNext: (() => void) | null;
  onRetry: (coins: number) => void;
  /** Leaves the level for the helpers shelf. */
  onShop: (coins: number) => void;
}

const HELPERS: Helper[] = ['cool_water', 'low_fire', 'big_fan', 'lantern'];

const buzz = (pattern: number | number[]) => {
  if (getSoundsHapticsPref()) navigator.vibrate?.(pattern);
};

const shuffled = <T,>(list: T[]) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** The letters for one pot, mixed, with the decoy (id -1) if the level has one. */
const tilesFor = (letters: string, decoy: string | null): Tile[] =>
  shuffled([...[...letters].map((char, id) => ({ id, char })), ...(decoy ? [{ id: -1, char: decoy }] : [])]);

/** One level, full screen. The game object lives in a ref so the clock and the player's words never overwrite each other. */
export function WordPotGame({ level, coins, pot, off, bag, onCoinBuy, onBagUse, onPot, onFinish, onExit, onNext, onRetry, onShop }: Props) {
  const { showToast } = useToast();
  const [view, setView] = useState<Game>(() => newGame(level, coins));
  const game = useRef(view);
  const [phase, setPhase] = useState<'ready' | 'cooking' | 'paused' | 'busy' | 'offer' | 'over'>('ready');
  const [mix, setMix] = useState(() => ({ n: 0, tiles: tilesFor(level.rounds[0].letters, level.rounds[0].decoy) }));
  const [note, setNote] = useState<{ text: string; tone: 'good' | 'bad' | 'plain'; n: number }>({ text: 'Drag across the letters to spell a word.', tone: 'plain', n: 0 });
  const [muted, setMuted] = useState(arcade.isMuted());
  const [showResult, setShowResult] = useState(false);
  /** The helper being offered for sale; the clock waits while it is on screen. */
  const [offer, setOffer] = useState<PotItem | null>(null);
  const [buyBusy, setBuyBusy] = useState(false);
  const [effect, setEffect] = useState<{ kind: Effect; n: number } | null>(null);
  const lastSecond = useRef(0);
  const [voiceOn, setVoiceOn] = useState(getGameVoicePref);
  const still = usePrefersReducedMotion();

  const has = (key: string) => (pot?.items.find((i) => i.key === key)?.qty ?? 0) > 0;
  const wears = (key: string) => has(key) && !off.includes(key);
  const party = wears('party_kitchen');

  const say = (text: string, tone: 'good' | 'bad' | 'plain') => setNote((p) => ({ text, tone, n: p.n + 1 }));

  const apply = useCallback((next: Game) => {
    const was = game.current.status;
    game.current = next;
    setView(next);
    if (was !== 'cooking' || next.status === 'cooking') return;
    setPhase('over');
    onFinish(next);
    if (next.status === 'served') {
      arcade.win();
      shout(next.level.level % 5 ? 'full' : 'win');
      buzz([20, 60, 20, 60, 40]);
    } else {
      arcade.wrong();
      shout('lose');
      buzz([200, 80, 300]);
    }
  }, [onFinish]);

  // The fire. Time only moves while cooking.
  useEffect(() => {
    if (phase !== 'cooking') return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const { game: next, pepperFlared } = tick(game.current, Math.min(0.5, (now - last) / 1000));
      last = now;
      if (pepperFlared) {
        arcade.wrong();
        buzz(120);
        say(`The pepper flared! ${PEPPER_PENALTY} seconds gone.`, 'bad');
      }
      const second = Math.ceil(next.timeLeft);
      if (next.status === 'cooking' && second !== lastSecond.current) {
        lastSecond.current = second;
        if (second === 25) shout('hurry');
        if (second === 12) shout('smoke');
        if (second === 20 && canUse(next, 'cool_water')) say('Running hot? Cool Water below adds 20 seconds.', 'bad');
        if (second <= 10) {
          arcade.tick();
          buzz(25);
        } else if (second <= 25 && second % 2 === 0) arcade.tick();
      }
      apply(next);
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, apply]);

  // Drums for the last ten seconds, and all level long with the Party Kitchen. Faster as the food nears burning.
  const hot = view.timeLeft <= 20;
  const drumming = party || view.timeLeft <= 10;
  useEffect(() => {
    if (!drumming || phase !== 'cooking') return;
    let beat = 0;
    const id = window.setInterval(() => arcade.drum(beat++ % 4 === 0), hot ? 260 : 420);
    return () => window.clearInterval(id);
  }, [drumming, phase, hot]);

  // A call or a switched tab pauses the pot instead of burning it.
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === 'hidden') setPhase((p) => (p === 'cooking' ? 'paused' : p)); };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  // Stop the page behind from scrolling while a level is open.
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = before; hush(); };
  }, []);

  // Let the burn or the celebration play before the result card covers it.
  useEffect(() => {
    if (phase !== 'over') return;
    const id = window.setTimeout(() => setShowResult(true), view.status === 'burnt' ? 1600 : 900);
    return () => window.clearTimeout(id);
  }, [phase, view.status]);

  useEffect(() => {
    if (!effect) return;
    const id = window.setTimeout(() => setEffect(null), 2300);
    return () => window.clearTimeout(id);
  }, [effect]);

  /** The animation and sound that go with a helper. */
  function show(kind: Effect) {
    setEffect((p) => ({ kind, n: (p?.n ?? 0) + 1 }));
    buzz([30, 40, 60]);
    if (kind === 'cool_water') arcade.splash();
    else if (kind === 'big_fan') arcade.whoosh();
    else if (kind === 'second_fire') arcade.flare();
    else arcade.join();
  }

  function handleWord(word: string) {
    const { game: next, outcome } = submit(game.current, word);
    if (outcome.kind === 'plate') {
      arcade.correct();
      buzz(30);
      if (outcome.newPot) {
        const round = potOf(next);
        setMix({ n: next.round, tiles: tilesFor(round.letters, fanned(next) ? null : round.decoy) });
        shout('next');
        say(`Pot ${next.round + 1} of ${level.rounds.length}. New letters!`, 'good');
      } else {
        if (next.status === 'cooking') shout(outcome.combo > 1 ? 'ok3' : Math.random() < 0.5 ? 'ok1' : 'ok2');
        say(`${outcome.combo > 1 ? `Combo x${outcome.combo}! ` : ''}${word}: ${decodeMeaning(outcome.plate.meaning)}`, 'good');
      }
    } else if (outcome.kind === 'bonus') {
      arcade.click();
      shout('bonus');
      say(`${word} is a bonus word${outcome.seconds ? `. +${outcome.seconds}s` : ''}.`, 'good');
    } else if (outcome.kind === 'wrong') {
      arcade.wrong();
      shout('no');
      buzz([40, 40, 40]);
      say(`${word} is not on the menu. -${level.penalty}s`, 'bad');
    } else if (outcome.kind === 'repeat') {
      shout('dup');
      say(`You already served ${word}.`, 'plain');
    } else return;
    apply(next);
  }

  /** The server takes the helper from stock first; the clock waits while it answers. */
  async function spend(helper: Helper) {
    if (!pot || !canUse(game.current, helper)) return;
    const back = game.current.status === 'burnt' ? 'over' : 'cooking';
    setPhase('busy');
    try {
      // A coin-bought one goes first: it lives on this device, so there is nothing to ask the server.
      if (bag[helper]) onBagUse(helper);
      else {
        const left = await spendPotItem(helper);
        onPot({ ...pot, items: pot.items.map((i) => (i.key === helper ? { ...i, qty: left } : i)) });
      }
      const next = applyHelper(game.current, helper);
      game.current = next;
      setView(next);
      if (helper === 'big_fan') setMix((m) => ({ ...m, tiles: m.tiles.filter((t) => t.id !== -1) }));
      setShowResult(false);
      show(helper);
      setPhase('cooking');
    } catch (e) {
      console.warn('spendPotItem failed', e);
      showToast("Couldn't use that helper. Check your connection.", { type: 'error' });
      setPhase(back);
    }
  }

  function openOffer(item: PotItem) {
    hush();
    setOffer(item);
    setPhase('offer');
  }

  function closeOffer() {
    setOffer(null);
    setPhase(game.current.status === 'burnt' ? 'over' : 'cooking');
  }

  async function buy() {
    if (!offer) return;
    setBuyBusy(true);
    try {
      const next = await buyPotItem(offer.key);
      setWalletCache(next.wallet);
      onPot(next);
      showToast(`${offer.name} added. Tap it to use it.`, { type: 'success' });
      closeOffer();
    } catch (e) {
      console.warn('buyPotItem failed', e);
      showToast("Couldn't buy that. Nothing was spent.", { type: 'error' });
    } finally {
      setBuyBusy(false);
    }
  }

  function buyWithCoins() {
    if (!offer) return;
    const price = COIN_PRICE[offer.key];
    if (game.current.coins < price) return;
    const next = { ...game.current, coins: game.current.coins - price };
    game.current = next;
    setView(next);
    onCoinBuy(offer.key, next.coins);
    showToast(`${offer.name} added. Tap it to use it.`, { type: 'success' });
    closeOffer();
  }

  /** A helper that is owned but has nothing to do right now says why, and is not used up. */
  function tap(helper: Helper) {
    if (canUse(game.current, helper)) return void spend(helper);
    say(
      helper === 'lantern' ? (level.lightsEvery ? 'Your lantern is already lit.' : 'No blackout on this level. Your Lantern is saved.')
        : helper === 'big_fan' ? (fanned(game.current) ? 'The air is already clear.' : 'Nothing to blow away here. Your Big Fan is saved.')
          : 'The fire is already turned down.',
      'plain',
    );
  }

  function toggleVoice() {
    hush();
    setGameVoicePref(!voiceOn);
    setVoiceOn(!voiceOn);
    say(voiceOn ? 'Voice off. Sound effects stay on.' : 'Voice on.', 'plain');
  }

  const secondsLeft = Math.ceil(view.timeLeft);
  const share = Math.max(0, Math.min(1, view.timeLeft / level.time));
  const earned = stars(view);
  const round = potOf(view);
  const cooking = phase === 'cooking';
  const smoke = fanned(view) ? 0 : level.smokeEvery;
  const oil = fanned(view) ? 0 : level.oilEvery;
  const hasDecoy = level.rounds.some((r) => r.decoy);
  const secondFire = pot?.items.find((i) => i.key === 'second_fire');
  // All of them, always: what you bought should be where you can see it.
  const shelf = pot?.items.filter((i) => HELPERS.includes(i.key as Helper)) ?? [];
  const balance = pot?.wallet.balance ?? 0;
  const stock = (item: PotItem) => item.qty + (bag[item.key] ?? 0);

  const screen = [
    'wp-screen',
    `is-stage-${[3, 7, 11, 19, 29, 30].findIndex((last) => level.level <= last) + 1}`,
    cooking && secondsLeft <= 10 ? 'is-danger' : '',
    still ? 'is-still' : '',
    wears('clay_pot') ? 'is-clay' : '',
    wears('golden_ladle') ? 'is-gold' : '',
    party ? 'is-party' : '',
  ].filter(Boolean).join(' ');

  return (
    <div className={screen} data-no-feedback role="dialog" aria-modal="true" aria-label={`Word Pot level ${level.level}`}>
      <div className="wp-inner">
        <header className="wp-top">
          <button type="button" className="wp-icon" onClick={() => onExit(game.current.coins)} aria-label="Leave the level"><X size={18} /></button>
          <div className="wp-title">
            <p>Level {level.level}</p>
            <span>{level.rounds.length > 1 ? `Pot ${view.round + 1} of ${level.rounds.length}` : titleFor(level.level)}</span>
          </div>
          <span className="wp-coins" aria-label={`${view.coins} coins`}><Coins size={14} />{view.coins}</span>
          <button type="button" className={`wp-icon${voiceOn ? '' : ' is-off'}`} role="switch" aria-checked={voiceOn} aria-label="Game voice" title={voiceOn ? 'Turn voice off' : 'Turn voice on'} onClick={toggleVoice}>
            {voiceOn ? <Mic size={18} /> : <MicOff size={18} />}
          </button>
          <button type="button" className="wp-icon" onClick={() => { hush(); setMuted(arcade.toggleMute()); }} aria-label={muted ? 'Turn sound on' : 'Turn sound off'}>
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          <button type="button" className="wp-icon" onClick={() => setPhase('paused')} disabled={!cooking} aria-label="Pause"><Pause size={18} /></button>
        </header>

        <div className="wp-timer">
          <div className="wp-track" role="progressbar" aria-label="Time left" aria-valuemin={0} aria-valuemax={level.time} aria-valuenow={Math.min(secondsLeft, level.time)}>
            <span style={{ width: `${share * 100}%` }} className={share <= 0.25 ? 'is-low' : share <= 0.5 ? 'is-mid' : ''} />
          </div>
          <b><Timer size={14} />{secondsLeft}s</b>
        </div>

        {round.pepper && phase !== 'ready' && (
          <p className={`wp-pepper${view.pepperLeft <= 5 ? ' is-urgent' : ''}`}>
            <Flame size={13} />Use <b>{round.pepper}</b> within {Math.ceil(view.pepperLeft)}s
          </p>
        )}

        <section className="wp-table">
        <ul className={`wp-plates ${round.plates.length <= 4 ? 'is-few' : round.plates.length <= 6 ? 'is-some' : 'is-many'}`} aria-label="Plates to fill">
          {round.plates.map((plate) => {
            const word = view.served[plate.id];
            return (
              <li key={`${view.round}-${plate.id}`} className={`wp-plate${word ? ' is-full' : ''}${plate.golden ? ' is-golden' : ''}`} aria-label={word ?? `Empty plate, ${plate.length} letters`}>
                {Array.from({ length: plate.length }, (_, i) => (
                  <span key={i} style={{ animationDelay: `${i * 0.06}s` }}>{word?.[i]}</span>
                ))}
              </li>
            );
          })}
        </ul>
        <p key={`note-${note.n}`} className={`wp-note is-${note.tone}`} role="status">{note.text}</p>
        </section>

        <PotWheel
          key={`pot-${mix.n}`}
          tiles={mix.tiles}
          pepper={round.pepper}
          heat={1 - share}
          burnt={view.status === 'burnt'}
          disabled={!cooking}
          dark={view.darkLeft > 0}
          smokeEvery={smoke}
          oilEvery={oil}
          effect={effect}
          lowFire={view.lowFireLeft > 0}
          lantern={view.helpers.includes('lantern')}
          onWord={handleWord}
          onPick={(n) => { arcade.click(); buzz(8 + n); }}
          before={
            <button type="button" className="wp-tool" disabled={!cooking} onClick={() => setMix((m) => ({ ...m, n: m.n + 1, tiles: shuffled(m.tiles) }))}>
              <Shuffle size={18} />Stir
            </button>
          }
          after={
            <button type="button" className="wp-tool" aria-label={`Add ${RESCUE_SECONDS} seconds for ${RESCUE_COST} coins`} disabled={!cooking || view.coins < RESCUE_COST || view.rescues >= RESCUE_LIMIT} onClick={() => { apply(rescue(game.current)); show('rescue'); }}>
              <Timer size={18} />+{RESCUE_SECONDS}s · {RESCUE_COST}c
            </button>
          }
        />

        {!!shelf.length && (
          <div className={`wp-helpers${cooking && secondsLeft <= 20 ? ' is-nudge' : ''}`} aria-label="Gem helpers">
            {shelf.map((item) => {
              const h = item.key as Helper;
              const owned = stock(item);
              return owned > 0 ? (
                <span key={h} className="wp-pair">
                  <button type="button" className={`wp-helper${canUse(view, h) ? '' : ' is-idle'}`} disabled={!cooking} onClick={() => tap(h)}>
                    {item.name}<b>{owned}</b>
                  </button>
                  <button type="button" className="wp-more" disabled={!cooking} onClick={() => openOffer(item)} aria-label={`Buy more ${item.name}`}><Plus size={13} /></button>
                </span>
              ) : (
                <span key={h} className="wp-pair">
                  <button type="button" className="wp-helper is-shop" disabled={!cooking} onClick={() => openOffer(item)} aria-label={`Get ${item.name}`}>
                    {item.name}<b>{view.coins >= COIN_PRICE[h] ? <><Coins size={10} />{COIN_PRICE[h]}</> : <><Gem size={10} />{item.price}</>}</b>
                  </button>
                </span>
              );
            })}
          </div>
        )}

      </div>

      {phase === 'ready' && (
        <div className="wp-veil">
          <motion.div className="wp-card" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
            <p className="wp-kicker">Level {level.level} · {titleFor(level.level)}</p>
            <h2>{level.rounds.length > 1 ? `${level.rounds.length} pots, ` : ''}{platesLeft(view)} plates, {level.time} seconds</h2>
            <ul>
              {level.level === 1 && <li>Spell words from the letters in the pot.</li>}
              {!!level.pepperEvery && <li><b>Pepper:</b> use the marked letter every {level.pepperEvery}s or the fire jumps.</li>}
              {!!level.smokeEvery && <li><b>Smoke:</b> letters swap places.</li>}
              {!!level.oilEvery && <li><b>Oil:</b> a splash hides a letter. Tap to wipe it.</li>}
              {hasDecoy && <li><b>Decoy:</b> one letter belongs in no word.</li>}
              {!!level.lightsEvery && <li><b>Blackout:</b> the light goes and the letters vanish.</li>}
              {round.plates.some((p) => p.golden) && <li><b>Party order:</b> the golden plate pays extra coins.</li>}
              <li>A wrong word costs {level.penalty}s.</li>
            </ul>
            <button type="button" className="wp-primary" onClick={() => { arcade.unlock(); arcade.start(); shout('next'); setPhase('cooking'); }}>
              <Flame size={16} />Light the fire
            </button>
          </motion.div>
        </div>
      )}

      {phase === 'paused' && (
        <div className="wp-veil is-solid">
          <div className="wp-card">
            <h2>Pot off the fire</h2>
            <p>The clock is stopped.</p>
            <button type="button" className="wp-primary" onClick={() => setPhase('cooking')}><Play size={16} />Keep cooking</button>
            <button type="button" className="wp-ghost" role="switch" aria-checked={voiceOn} onClick={toggleVoice}>
              <Mic size={16} />Game voice: {voiceOn ? 'on' : 'off'}
            </button>
            <button type="button" className="wp-ghost" onClick={() => onExit(game.current.coins)}>Leave the level</button>
          </div>
        </div>
      )}

      {showResult && phase === 'over' && (
        <div className="wp-veil">
          {view.status === 'served' && <Confetti />}
          <motion.div className="wp-card" initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
            {view.status === 'served' ? (
              <>
                <div className="wp-stars" role="img" aria-label={`${earned} of 3 stars`}>
                  {[1, 2, 3].map((n) => (
                    <motion.span key={n} initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.2 + n * 0.18, type: 'spring' }}>
                      <Star size={38} className={n <= earned ? 'is-won' : ''} />
                    </motion.span>
                  ))}
                </div>
                <h2>Food is ready</h2>
                <p>{secondsLeft} seconds to spare</p>
                {onNext
                  ? <button type="button" className="wp-primary" onClick={onNext}>Next level</button>
                  : <p>You cleared all 30 levels. Owambe Master!</p>}
              </>
            ) : (
              <>
                <h2>You burnt the pot</h2>
                <p>{platesLeft(view)} plate{platesLeft(view) === 1 ? '' : 's'} short. The same pot is waiting: think it through and try again.</p>
                {secondFire && stock(secondFire) > 0 && canUse(view, 'second_fire') && (
                  <button type="button" className="wp-primary" onClick={() => spend('second_fire')}><Flame size={16} />Second Fire ({stock(secondFire)} left)</button>
                )}
                {secondFire && stock(secondFire) === 0 && canUse(view, 'second_fire') && (
                  <button type="button" className="wp-ghost" onClick={() => openOffer(secondFire)}><Gem size={15} />So close? Second Fire adds 30 seconds</button>
                )}
                <button type="button" className={secondFire && stock(secondFire) > 0 && canUse(view, 'second_fire') ? 'wp-ghost' : 'wp-primary'} onClick={() => onRetry(game.current.coins)}>Cook again</button>
              </>
            )}
            <button type="button" className="wp-ghost" onClick={() => onExit(game.current.coins)}>All levels</button>
          </motion.div>
        </div>
      )}

      {phase === 'offer' && offer && (
        <div className="wp-veil is-solid">
          <motion.div className="wp-card" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
            <p className="wp-kicker">Kitchen helper</p>
            <h2>{offer.name}</h2>
            <p>{offer.blurb}</p>
            <p><b>{offer.price} gems</b> for {offer.uses} uses. You have {balance}.</p>
            {balance >= offer.price ? (
              <button type="button" className="wp-primary" disabled={buyBusy} onClick={buy}><Gem size={16} />{buyBusy ? 'Buying…' : `Buy for ${offer.price} gems`}</button>
            ) : (
              <p>You need {offer.price - balance} more gems. Gems are won by finishing in the weekly top 10.</p>
            )}
            {view.coins >= COIN_PRICE[offer.key] ? (
              <button type="button" className="wp-primary" disabled={buyBusy} onClick={buyWithCoins}><Coins size={16} />Buy 1 for {COIN_PRICE[offer.key]} coins</button>
            ) : (
              <p>Or 1 use for {COIN_PRICE[offer.key]} coins. You have {view.coins}.</p>
            )}
            <button type="button" className={balance >= offer.price || view.coins >= COIN_PRICE[offer.key] ? 'wp-ghost' : 'wp-primary'} disabled={buyBusy} onClick={closeOffer}>{view.status === 'burnt' ? 'Back' : 'Keep cooking'}</button>
            <button type="button" className="wp-ghost" disabled={buyBusy} onClick={() => onShop(game.current.coins)}>See all helpers</button>
          </motion.div>
        </div>
      )}
    </div>
  );
}
