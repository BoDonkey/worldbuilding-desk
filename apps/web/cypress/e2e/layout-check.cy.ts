import {findLayoutProblems} from '../support/layoutAudit';

/**
 * No control may be cut off, spill out of its box, or lose part of its focus
 * ring (4.112). A failure names the page, the window size, the control, and
 * the box that cuts it. A row that scrolls sideways on purpose carries
 * `data-scrolls-sideways`.
 */
const SIZES = [
  [1400, 900],
  [1000, 900],
  [780, 900],
  // The smallest desktop window (1024 × 640, less its frame) at Interface size 125% (4.115).
  [806, 465]
];
const PAGES = [
  '/projects', '/workspace', '/world-bible', '/world-canvas', '/corkboard', '/lore', '/canon-decisions', '/ask',
  '/ruleset', '/sheets', '/compendium', '/character-packages', '/portable-data', '/help'
];

/** Each opens from a page by pressing one button. */
const PANELS: Array<[name: string, page: string, button: RegExp]> = [
  ['Scenes drawer', '/workspace', /^Scenes$/],
  ['Context drawer', '/workspace', /^Context$/],
  ['Scratchpad', '/workspace', /^Scratchpad$/],
  ['Quick Corkboard', '/workspace', /^Corkboard$/],
  ['Snapshots', '/workspace', /^Snapshots$/],
  ['Find in scene', '/workspace', /^Find in scene$/],
  ['Status block', '/workspace', /^Insert Status Block$/],
  ['New World Bible record', '/world-bible', /^Create Manually$/],
  ['Categories', '/world-bible', /^Manage Categories$/],
  ['Locations', '/world-bible', /^Locations/],
  ['Outline import', '/corkboard', /^Import Outline$/],
  ['Story Dashboard', '/corkboard', /^Story Dashboard$/],
  ['Canvas lens', '/world-canvas', /^Bring into focus$/],
  ['Export backup', '/projects', /^Export Backup$/]
];

describe('Layout check', () => {
  let found: string[] = [];

  /** Moves between pages inside the app, as the rail does. */
  const goTo = (page: string) => {
    cy.window().then((win) => {
      win.history.pushState({}, '', page);
      win.dispatchEvent(new PopStateEvent('popstate'));
    });
    cy.location('pathname').should('eq', page);
    cy.get('main h1').should('be.visible');
    // Lists and settings load after the heading; there is no one thing to wait for on every page.
    cy.wait(400);
  };

  const check = (where: string) => SIZES.forEach(([width, height]) => {
    cy.viewport(width, height);
    cy.wait(100);
    cy.window().then((win) => {
      win.document.querySelectorAll('details').forEach((details) => { details.open = true; });
      findLayoutProblems(win).forEach(({control, problem}) => found.push(`${where} at ${width}×${height}: ${control}: ${problem}`));
    });
  });

  const expectNoProblems = () => cy.then(() => {
    expect(found, `\n${found.join('\n')}\n`).to.have.length(0);
  });

  beforeEach(() => {
    found = [];
    cy.viewport(1400, 900);
    cy.visit('/');
    cy.seedSmokeProjectData();
    cy.reload();
    cy.contains('strong', 'Cypress Smoke Project').should('be.visible');
  });

  (['medium', 'large'] as const).forEach((size) => {
    it(`shows every control on every page with ${size} text`, () => {
      cy.document().then((doc) => { doc.documentElement.dataset.fontSize = size; });
      PAGES.forEach((page) => {
        goTo(page);
        check(page);
      });
      expectNoProblems();
    });
  });

  it('shows every control in Settings', () => {
    cy.setSeededProjectProvider('ollama');
    cy.visit('/settings');
    cy.contains('summary', 'AI Settings').click();
    cy.contains('button', 'Show advanced settings').click();
    cy.contains('button', 'Test connection').click();
    cy.contains('button', 'Use llama3.1:latest').should('exist');
    check('/settings');
    expectNoProblems();
  });

  it('shows every control in dialogs and drawers', () => {
    PANELS.forEach(([name, page, button]) => {
      cy.viewport(1400, 900);
      cy.visit(page);
      cy.get('main h1').should('be.visible');
      cy.contains('button', button).should('be.enabled').click();
      cy.wait(300);
      check(name);
    });
    expectNoProblems();
  });

  it('catches the cut-off controls it was written for', () => {
    cy.visit('/settings');
    cy.contains('summary', 'AI Settings').should('be.visible').then(($summary) => {
      const section = $summary[0].parentElement!;
      const problems = () => findLayoutProblems(section.ownerDocument.defaultView!).map(({control, problem}) => `${control}: ${problem}`);
      expect(problems()).to.deep.equal([]);

      // The Settings section headings before 4.112.
      section.style.overflow = 'hidden';
      expect(problems().join('\n')).to.match(/summary "AI Settings": focus ring cut off \(left, right, top/);
      section.style.overflow = '';

      // A raised pill in a row that scrolls sideways (4.106).
      section.insertAdjacentHTML('beforebegin',
        '<div style="overflow-x:auto;height:40px"><button style="margin-top:-3px;height:30px;outline:none">Pill</button></div>');
      expect(problems().join('\n')).to.match(/button "Pill": top cut off/);
      section.previousElementSibling!.innerHTML = '<div style="border:1px solid;width:60px"><button style="width:90px">Wide</button></div>';
      expect(problems().join('\n')).to.match(/button "Wide": right spills out/);
    });
  });
});
