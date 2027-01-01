import { useState } from 'react';
import { Button } from '../../components/ui/Button';

/** Four digits: either choosing the parent PIN or entering it. */
export function PinForm({ label, action, onSubmit }: { label: string; action: string; onSubmit: (pin: string) => boolean | void }) {
  const [pin, setPin] = useState('');
  const [wrong, setWrong] = useState(false);
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (pin.length !== 4) return;
        if (onSubmit(pin) === false) {
          setWrong(true);
          setPin('');
        }
      }}
    >
      <label htmlFor="kids-pin" className="text-sm font-semibold text-ink-900">{label}</label>
      <div className="flex gap-2">
        <input
          id="kids-pin"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          value={pin}
          onChange={(e) => { setPin(e.target.value.replace(/\D/g, '')); setWrong(false); }}
          className="w-28 rounded-control border border-line bg-paper px-3 text-center text-xl tracking-[0.5em] text-ink-900"
        />
        <Button type="submit" disabled={pin.length !== 4}>{action}</Button>
      </div>
      {wrong && <p role="alert" className="text-sm text-ink-900">That is not the PIN.</p>}
    </form>
  );
}
