import { stops } from './navigation';
import { useEffect, useRef, useState } from 'react';
import { Map, Volume2, VolumeX, ArrowRight, Compass, X, Navigation } from 'lucide-react';
import { mount, type Controls, type Mode } from './world';
import './journey.css';
type Props = {
  city: boolean;
  lang: 'uz' | 'en';
  girl: boolean;
  chopon: boolean;
  muted: boolean;
  toggle: () => void;
  register: () => void;
  archery: () => void;
};
export default function Journey({ city, lang, girl, chopon, muted, toggle, register, archery }: Props) {
  const txt = (a: string, b: string) => (lang === 'uz' ? a : b);
  const [mode, setMode] = useState<Mode>(city ? 'walk' : 'intro'),
    [zone, near] = useState(''),
    [failed, fail] = useState(false),
    [step, setStep] = useState(0),
    [dish, select] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null),
    music = useRef<HTMLAudioElement>(null);
  const control = useRef<Controls>({ mode, x: 0, z: 0, dish: 0, step: 0, target: null }).current;
  const go = (m: Mode) => {
    control.mode = m;
    control.target = null;
    setMode(m);
  };
  useEffect(() => {
    try {
      return mount(canvas.current!, control, girl, chopon, near, () => fail(true));
    } catch {
      fail(true);
    }
  }, [control, girl, chopon]);
  const play = () => {
    const a = music.current!;
    a.volume = 0.32;
    void a.play().catch(() => {});
  };
  useEffect(() => {
    const update = () => {
      if (document.hidden || muted) music.current?.pause();
      else if (mode !== 'intro') play();
    };
    update();
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, [mode, muted]);
  const dishes = [txt('Osh', 'Plov'), txt('Somsa', 'Samsa'), txt('Qozon kabob', 'Kazan kebab')];
  const recipes =
    lang === 'uz'
      ? [
          ['Go‘shtni qovuring', 'Sabzi soling', 'Guruchni damlang'],
          ['Xamirni yoying', 'Qiymani joylang', 'Sedana seping'],
          ['Go‘shtni qizartiring', 'Kartoshka qo‘shing', 'Ko‘kat seping'],
        ]
      : [
          ['Brown the meat', 'Add carrots', 'Steam the rice'],
          ['Roll the dough', 'Add filling', 'Sprinkle seeds'],
          ['Sear the meat', 'Add potatoes', 'Add herbs'],
        ];
  function pad(e: React.PointerEvent<HTMLButtonElement>) {
    const b = e.currentTarget.getBoundingClientRect();
    control.x = ((e.clientX - b.left) / b.width) * 2 - 1;
    control.z = ((e.clientY - b.top) / b.height) * 2 - 1;
    control.target = null;
    e.currentTarget.style.setProperty('--x', Math.max(-32, Math.min(32, control.x * 35)) + 'px');
    e.currentTarget.style.setProperty('--z', Math.max(-32, Math.min(32, control.z * 35)) + 'px');
  }
  function release(e: React.PointerEvent<HTMLButtonElement>) {
    control.x = control.z = 0;
    e.currentTarget.removeAttribute('style');
  }
  const close = () => go('walk');
  return (
    <section
      className={'kok ' + mode}
      onPointerDown={() => {
        if (!muted && music.current?.paused) play();
      }}
    >
      <canvas ref={canvas} aria-label={txt('Qo‘qon maydoni', 'Kokand square')} />
      <audio loop preload="none" ref={music} src="/kokand/dawn.mp3" />
      <div className="shade" />
      <div className="tools">
        <button
          aria-label={txt('Ovoz', 'Sound')}
          aria-pressed={!muted}
          onClick={() => {
            if (muted) play();
            toggle();
          }}
        >
          {muted ? <VolumeX /> : <Volume2 />}
        </button>
        {mode === 'walk' && (
          <>
            <button aria-label={txt('Xarita', 'Map')} onClick={() => go('map')}>
              <Map />
            </button>
            {!city && (
              <button aria-label={txt('Chiqish', 'Exit')} onClick={() => go('intro')}>
                <X />
              </button>
            )}
          </>
        )}
      </div>
      {failed ? (
        <div className="sheet">
          <p>{txt('3D sahna yuklanmadi.', '3D scene unavailable.')}</p>
          <button onClick={city ? archery : register}>{txt('Davom etish', 'Continue')}</button>
        </div>
      ) : mode === 'intro' ? (
        <>
          <header>
            <span>✦　{txt('Farg‘ona vodiysi', 'Fergana Valley')}　✦</span>
            <h1>UZLAND</h1>
          </header>
          <footer>
            <div className="kicker">01　/　{txt('Qo‘qon', 'Kokand')}</div>
            <h2>{txt('Xudoyorxon o‘rdasi', 'Khudayar Khan Palace')}</h2>
            <div className="actions">
              <button className="primary" onClick={() => go('walk')}>
                <Compass />
                {txt('Qo‘qonni kezish', 'Explore Kokand')}
              </button>
              <button onClick={register}>
                {txt('Asosiy sayohat', 'Main journey')}
                <ArrowRight />
              </button>
            </div>
          </footer>
        </>
      ) : mode === 'walk' ? (
        <>
          <div className="hint">
            {txt('Qo‘qon', 'Kokand')} ·{' '}
            {zone === 'cook' ? txt('Choyxona', 'Tea house') : txt('O‘rda tomon', 'Palace square')}
          </div>
          <button
            className="pad"
            aria-label={txt('Harakat', 'Move')}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              pad(e);
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) pad(e);
            }}
            onLostPointerCapture={release}
            onPointerUp={release}
            onPointerCancel={release}
          >
            <i />
          </button>
          <button
            className="primary action"
            onClick={() => go(zone === 'cook' ? 'cook' : zone === 'gate' ? 'gate' : 'map')}
          >
            <Navigation />
            {zone === 'cook'
              ? txt('Taom pishirish', 'Cook')
              : zone === 'gate'
                ? txt('O‘rdaga kirish', 'Enter palace')
                : txt('Manzil tanlash', 'Choose stop')}
          </button>
        </>
      ) : (
        <div className="sheet">
          <button className="close" aria-label={txt('Yopish', 'Close')} onClick={close}>
            <X />
          </button>
          {mode === 'map' ? (
            <>
              <h2>{txt('Qayerga boramiz?', 'Where to?')}</h2>
              <div className="actions">
                {[txt('O‘rda', 'Palace'), txt('Choyxona', 'Tea house'), txt('Ariq bo‘yi', 'Canal')].map(
                  (name, i) => (
                    <button
                      key={name}
                      onClick={() => {
                        close();
                        control.target = stops[i];
                      }}
                    >
                      {name}
                    </button>
                  ),
                )}
              </div>
            </>
          ) : mode === 'gate' ? (
            <>
              <h2>{txt('Xudoyorxon o‘rdasi', 'Khudayar Khan Palace')}</h2>
              <button className="primary" onClick={city ? archery : register}>
                {city ? txt('Kamondan otish', 'Archery trial') : txt('Asosiy sayohat', 'Main journey')}
                <ArrowRight />
              </button>
            </>
          ) : (
            <>
              <h2>{txt('Choyxona', 'Tea house')}</h2>
              <div className="actions">
                {dishes.map((d, i) => (
                  <button
                    aria-pressed={i === dish}
                    key={d}
                    onClick={() => {
                      select(i);
                      control.dish = i;
                      setStep(0);
                      control.step = 0;
                    }}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <button
                className="primary"
                onClick={() => {
                  if (step === 3) {
                    close();
                    control.step = 0;
                    setStep(0);
                  } else setStep(++control.step);
                }}
              >
                {step === 3
                  ? txt('Tayyor · Maydonga qaytish', 'Ready · Back to square')
                  : step + 1 + '/3 · ' + recipes[dish][step]}
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
