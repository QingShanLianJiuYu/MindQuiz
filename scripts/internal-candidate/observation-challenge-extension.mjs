import assert from 'node:assert/strict';
import { observationTest } from '../../js/productObservationContent.js';
import { renderCatalogLink } from './catalog.mjs';

const { id, name, summary } = observationTest;
const route = `/candidate/research/${id}/`;
const documentPath = `${route.slice(1)}index.html`;
const cover = `assets/internal-candidate/${id}.webp`;

function replaceOnce(source, previous, next) {
  assert.equal(source.split(previous).length, 2, 'Unexpected observation composition marker.');
  return source.replace(previous, () => next);
}

function extendBoot(source) {
  const gate = "  if (!internalPractice) return '';";
  const dispatch = "  } else {\n    const { mountCandidate } = await import('./candidate-entry.js');";
  source = replaceOnce(source, gate, `  if (internalPractice === 'observation' && path === '${route.slice(0, -1)}') return 'observation';\n${gate}`);
  return replaceOnce(source, dispatch, `  } else if (practice === 'observation') {
    const [{ mountInternalLogic }, { observationTest }, views] = await Promise.all([
      import('./internal-logic-entry.js'),
      import('./productObservationContent.js'),
      import('./productObservationView.js'),
    ]);
    mountInternalLogic({
      test: observationTest,
      renderIntro: views.renderObservationIntro,
      renderReport: views.renderObservationReport,
      renderVisual: views.renderObservationVisual,
      returnToCatalog: () => returnFromPractice('${id}', true),
    });
${dispatch}`);
}

function extendEntry(source) {
  // The existing logic practice supplies the complete correctness lifecycle.
  // Its original/second sets keep the existing renderers and modal selectors.
  const signature = '  test: logicTest = defaultLogicTest, setChoice,';
  source = replaceOnce(source, signature, `${signature}
  renderIntro = renderLogicIntro, renderReport = renderLogicReport, renderVisual = renderLogicVisual,`);
  source = replaceOnce(source, '    renderLogicIntro(logicTest,', '    renderIntro(logicTest,');
  source = replaceOnce(source, '    renderLogicReport(logicTest,', '    renderReport(logicTest,');
  return replaceOnce(source, 'error, renderVisual: renderLogicVisual,', 'error, renderVisual,');
}

export const observationChallengeExtension = {
  catalogIds: [id],
  routes: { [route]: documentPath },
  sourceFiles: ['js/productObservationContent.js', 'js/productObservationView.js', 'css/product-observation.css', cover],
  adaptFiles(files, ordinaryDocuments) {
    const modify = (path, render) => files.set(path, Buffer.from(render(files.get(path).toString('utf8'))));
    modify('js/candidate-boot.js', extendBoot);
    modify('js/internal-logic-entry.js', extendEntry);
    files.set(documentPath, Buffer.from(files.get('candidate/research/logic-challenge/index.html')));
    modify(documentPath, source => replaceOnce(
      replaceOnce(source, 'data-internal-practice="logic"', 'data-internal-practice="observation"'),
      'href="/css/product-logic.css"', 'href="/css/product-observation.css"',
    ));
    const card = renderCatalogLink({
      id, route, name, summary, kind: '趣味观察', facts: '4 回合 · 不限时', cover: `/${cover}`,
    });
    for (const path of ordinaryDocuments) {
      modify(path, source => {
        const start = source.indexOf('<template id="mq-internal-exercises">');
        assert.ok(start >= 0, 'Missing internal exercise template.');
        const end = source.indexOf('</template>', start);
        assert.ok(end > start, 'Missing end of internal exercise template.');
        return `${source.slice(0, end)}\n${card}\n${source.slice(end)}`;
      });
    }
  },
};
