import { useState } from 'react';
import KimGameApp from './components/KimGameApp';
import { currentUser, logout } from './core/auth';
import { gameById } from './core/games';
import { useT } from './core/i18n';
import { CorsiGame } from './games/corsi/CorsiGame';
import { FlashGame } from './games/flash/FlashGame';
import { NBackGame } from './games/nback/NBackGame';
import { PrecisionGame } from './games/precision/PrecisionGame';
import { StroopGame } from './games/stroop/StroopGame';
import { RingGame } from './games/ring/RingGame';
import { go, href, useRoute } from './router';
import { AuthScreen } from './screens/AuthScreen';
import { GameDetail } from './screens/GameDetail';
import { Home } from './screens/Home';

export default function App() {
  const [user, setUser] = useState<string | null>(currentUser);
  const route = useRoute();

  if (!user) {
    return (
      <AuthScreen
        onDone={(name) => {
          setUser(name);
          go(href.home);
        }}
      />
    );
  }

  if (route.name === 'game') return <GameDetail key={route.id} game={gameById(route.id)!} user={user} />;

  if (route.name === 'play') {
    if (route.id === 'ring') return <RingGame user={user} />;
    if (route.id === 'precision') return <PrecisionGame user={user} />;
    if (route.id === 'flash') return <FlashGame user={user} />;
    if (route.id === 'nback') return <NBackGame user={user} />;
    if (route.id === 'corsi') return <CorsiGame user={user} />;
    if (route.id === 'stroop') return <StroopGame user={user} />;
    return <KimPlay user={user} />;
  }

  return (
    <Home
      user={user}
      onLogout={() => {
        logout();
        setUser(null);
      }}
    />
  );
}

/** Kim's Game keeps its own engine; we just hand it the logged-in name. */
function KimPlay({ user }: { user: string }) {
  const t = useT();
  useState(() => {
    try {
      window.localStorage.setItem('kim_game_player', user);
    } catch {
      /* ignore */
    }
  });
  return (
    <>
      <a
        href={href.game('kim')}
        className="fixed left-3 top-3 z-50 rounded-full bg-slate-900/80 px-3 py-2 text-sm font-semibold text-slate-300 ring-1 ring-white/10 backdrop-blur"
      >
        ← {t('Zpět', 'Back')}
      </a>
      <KimGameApp />
    </>
  );
}
