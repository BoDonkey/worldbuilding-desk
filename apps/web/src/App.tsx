import {
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode
} from 'react';
import {
  BrowserRouter,
  HashRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation
} from 'react-router';
import {Navigation} from './components/Navigation';
import {AppNotifications} from './components/common';
import {ThemeProvider} from './contexts/ThemeContext';
import {AccessibilityProvider} from './contexts/AccessibilityContext';
import {CommandPaletteProvider} from './contexts/CommandPaletteContext';
import {StatPinPanel} from './components/StatPinPanel';
import {useAppStore} from './store/appStore';
import {recordDiagnostic} from './services/errors';
import {
  migrateBrowserKeysToDesktopVault,
  registerBrowserKeySecrets
} from './services/llm/providerKeyStore';
import {getProjectCapabilities} from './projectMode';
import {useRouteDebug} from './utils/routeDebug';
import ProjectsRoute from './routes/ProjectsRoute';
import WorldBibleRoute from './routes/WorldBibleRoute';
import WorkspaceRoute from './routes/WorkspaceRoute';
import CorkboardRoute from './routes/CorkboardRoute';
import WorldCanvasRoute from './routes/WorldCanvasRoute';
import SettingsRoute from './routes/SettingsRoute';
import CharacterSheetsPageRoute from './routes/CharacterSheetsPageRoute';
import CharacterPackagesRoute from './routes/CharacterPackagesRoute';
import PortableDataRoute from './routes/PortableDataRoute';
import CompendiumRoute from './routes/CompendiumRoute';
import RulesetRoute from './routes/RulesetRoute';
import LoreRoute from './routes/LoreRoute';
import CanonDecisionsRoute from './routes/CanonDecisionsRoute';
import AskProjectRoute from './routes/AskProjectRoute';
import HelpRoute from './routes/HelpRoute';
import {getAllProjects} from './services/storage';
import {createFirstRunProject, hasCheckedFirstRun, markFirstRunChecked} from './services/onboarding/firstRun';
import appShellStyles from './styles/AppShell.module.css';
import {UpdateNotice} from './components/Updates/UpdateNotice';
import {useOpenProjectSettings} from './hooks/useOpenProjectSettings';
import {useScheduledBackupRunner} from './hooks/useScheduledBackups';
import {useSpellCheckSync} from './hooks/useSpellCheck';

const routeWindowScrollPositions = new Map<string, number>();

function HomeRoute() {
  const activeProject = useAppStore((s) => s.activeProject);
  const setActiveProject = useAppStore((s) => s.setActiveProject);
  const saveProjectSettings = useAppStore((s) => s.saveProjectSettings);
  const [ready, setReady] = useState(Boolean(activeProject));

  useEffect(() => {
    if (activeProject || hasCheckedFirstRun()) {
      setReady(true);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const projects = await getAllProjects();
        if (projects.length === 0) {
          const project = await createFirstRunProject({saveProjectSettings});
          if (!cancelled) await setActiveProject(project);
        }
      } catch (error) {
        console.error('First-run project setup failed.', error);
      } finally {
        markFirstRunChecked();
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeProject, saveProjectSettings, setActiveProject]);

  if (!ready) return null;
  return <Navigate to={activeProject ? '/workspace' : '/projects'} replace />;
}

function CharacterToolsCompatibilityRedirect() {
  const location = useLocation();
  if (new URLSearchParams(location.search).get('view') === 'sheets') {
    return <Navigate to='/sheets' replace state={location.state} />;
  }
  return (
    <Navigate
      to='/world-bible'
      replace
      state={{focusCategorySlug: 'characters'}}
    />
  );
}

function OptionalSystemsGate({
  children,
  capability
}: {
  children: ReactNode;
  capability: 'gameSystems' | 'ruleAuthoring';
}) {
  const activeProject = useAppStore((s) => s.activeProject);
  const projectSettings = useAppStore((s) => s.projectSettings);
  const settingsFailed = useAppStore((s) => s.projectSettingsStatus === 'error');
  const capabilities = getProjectCapabilities(activeProject ? projectSettings : null);
  const enabled =
    capability === 'gameSystems'
      ? capabilities.canUseGameSystems
      : capabilities.canUseRuleAuthoring;

  // After a reload the settings arrive a moment later; deciding now would leave the page (4.114).
  if (activeProject && !projectSettings && !settingsFailed) return null;

  if (activeProject && !enabled) {
    return <Navigate to='/workspace' replace />;
  }

  return <>{children}</>;
}

function AppShellLayout() {
  const location = useLocation();
  const isRailCollapsed = useAppStore((s) => s.isRailCollapsed);
  const setRailCollapsed = useAppStore((s) => s.setRailCollapsed);
  useOpenProjectSettings();
  useScheduledBackupRunner();
  useSpellCheckSync();

  useLayoutEffect(() => {
    const path = location.pathname;
    if (path === '/workspace') {
      return;
    }

    const savedScrollY = routeWindowScrollPositions.get(path);
    if (typeof savedScrollY === 'number' && savedScrollY > 0) {
      window.scrollTo({top: savedScrollY, left: 0, behavior: 'auto'});
    }

    return () => {
      routeWindowScrollPositions.set(path, window.scrollY);
    };
  }, [location.pathname]);

  return (
    <div className={appShellStyles.appShell}>
      <Navigation
        isRailCollapsed={isRailCollapsed}
        onToggleRail={() => setRailCollapsed(!isRailCollapsed)}
      />
      <main
        className={`${appShellStyles.main} ${
          isRailCollapsed ? appShellStyles.mainCollapsed : appShellStyles.mainExpanded
        }`}
      >
        <Outlet />
      </main>
      <StatPinPanel isRailCollapsed={isRailCollapsed} />
      <UpdateNotice />
      <AppNotifications />
    </div>
  );
}

function AppRoutes() {
  const location = useLocation();
  useRouteDebug(location.pathname);

  return (
    <CommandPaletteProvider>
      <Routes>
        <Route element={<AppShellLayout />}>
          <Route path='/' element={<HomeRoute />} />
          <Route path='/projects' element={<ProjectsRoute />} />
          <Route path='/lore' element={<LoreRoute />} />
          <Route path='/canon-decisions' element={<CanonDecisionsRoute />} />
          <Route path='/ask' element={<AskProjectRoute />} />
          <Route path='/world-bible' element={<WorldBibleRoute />} />
          <Route
            path='/ruleset'
            element={
              <OptionalSystemsGate capability='ruleAuthoring'>
                <RulesetRoute />
              </OptionalSystemsGate>
            }
          />
          <Route path='/characters' element={<CharacterToolsCompatibilityRedirect />} />
          <Route
            path='/sheets'
            element={
              <OptionalSystemsGate capability='ruleAuthoring'>
                <CharacterSheetsPageRoute />
              </OptionalSystemsGate>
            }
          />
          <Route path='/character-sheets' element={<Navigate to='/sheets' replace />} />
          <Route path='/character-packages' element={<CharacterPackagesRoute />} />
          <Route path='/portable-data' element={<PortableDataRoute />} />
          <Route path='/workspace' element={<WorkspaceRoute />} />
          <Route path='/corkboard' element={<CorkboardRoute />} />
          <Route path='/world-canvas' element={<WorldCanvasRoute />} />
          <Route
            path='/compendium'
            element={
              <OptionalSystemsGate capability='gameSystems'>
                <CompendiumRoute />
              </OptionalSystemsGate>
            }
          />
          <Route path='/settings' element={<SettingsRoute />} />
          <Route path='/help' element={<HelpRoute />} />
          <Route path='*' element={<Navigate to='/' replace />} />
        </Route>
      </Routes>
    </CommandPaletteProvider>
  );
}

// The desktop app loads index.html from disk. A path route there becomes a
// URL like file:///workspace with no file behind it, so a reload shows a
// blank page. Under file:// the route lives in the hash instead; the browser
// build keeps normal paths. The origin, and so the saved data, is unchanged.
const Router = window.location.protocol === 'file:' ? HashRouter : BrowserRouter;

function App() {
  const projectSettings = useAppStore((s) => s.projectSettings);
  useEffect(() => {
    const configs = projectSettings?.aiSettings?.configs;
    registerBrowserKeySecrets([
      configs?.anthropic?.apiKey,
      configs?.openai?.apiKey,
      configs?.gemini?.apiKey
    ]);
  }, [projectSettings]);
  useEffect(() => {
    // Desktop app: move keys older builds left in plaintext storage into the
    // OS-encrypted vault. A failure keeps the plaintext copy for the next try.
    migrateBrowserKeysToDesktopVault().catch((error: unknown) => {
      recordDiagnostic(error, {context: 'Moving saved API keys to secure storage'});
    });
  }, []);
  return (
    <ThemeProvider>
      <AccessibilityProvider>
        <Router>
          <AppRoutes />
        </Router>
      </AccessibilityProvider>
    </ThemeProvider>
  );
}

export default App;
