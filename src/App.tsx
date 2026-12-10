import KimGameApp from './components/KimGameApp';
import { Hub } from './hub/Hub';
import { useRoute } from './router';
import { SprintApp } from './sprint/SprintApp';

export default function App() {
  const route = useRoute();
  if (route === 'sprint') return <SprintApp />;
  if (route === 'kim')
    return (
      <>
        <a
          href="#/"
          className="fixed left-3 top-3 z-50 rounded-full bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-slate-300 ring-1 ring-white/10 backdrop-blur transition hover:text-white"
        >
          ← Všechny hry
        </a>
        <KimGameApp />
      </>
    );
  return <Hub />;
}
