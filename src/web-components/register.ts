/**
 * Web Components bridge — TEMPLATE_SPEC §9 (approved direction, 2026-11-28).
 *
 * Wraps the React components as standard Custom Elements so ANY host can
 * load them: Angular (Ojas Profile), React portals, or plain HTML.
 * The host loads ONE bundle (portal-ui-wc.js) and uses plain tags:
 *
 *   <portal-ask-panel title="Ask"></portal-ask-panel>
 *
 * Angular setup (one time):
 *   - add the bundle to angular.json "scripts" (or index.html <script>)
 *   - add CUSTOM_ELEMENTS_SCHEMA to the component/module schemas
 *   - set function props from TypeScript after view init:
 *       el.askHandler = async (q, history) => ({ ... })
 *     Function props are set as element PROPERTIES, never attributes.
 *
 * Events out: components dispatch CustomEvent from the element
 * (e.g. 'portal-export' with detail { format, text }).
 */
import React from 'react';
import { createRoot, Root } from 'react-dom/client';
import { AskPanel, AskAnswer } from '../components/AskPanel';
import { ExportFormat } from '../components/ExportToolbar';

type AskHandler = (question: string, history: AskAnswer[]) => Promise<AskAnswer>;

class PortalAskPanelElement extends HTMLElement {
  private root: Root | null = null;
  /** Set as a property from the host (Angular/React/JS), not an attribute. */
  askHandler: AskHandler = async (q: string) => ({
    id: String(Date.now()),
    question: q,
    text: 'Ask handler not configured by the host page.',
    source: 'portal',
  });
  exportHandler?: (format: ExportFormat, answer: AskAnswer) => void;

  connectedCallback() {
    // Light DOM on purpose (no shadow root): the components use Bootstrap
    // classes, and a shadow root would block the host page's Bootstrap CSS.
    const mount = document.createElement('div');
    this.appendChild(mount);
    this.root = createRoot(mount);
    this.render();
  }
  disconnectedCallback() {
    this.root?.unmount();
    this.root = null;
  }
  private render() {
    this.root?.render(
      React.createElement(AskPanel, {
        title: this.getAttribute('title') ?? 'Ask',
        onAsk: (q: string, h: AskAnswer[]) => this.askHandler(q, h),
        onExport: this.exportHandler
          ?? ((format: ExportFormat, answer: AskAnswer) => {
              this.dispatchEvent(new CustomEvent('portal-export', {
                detail: { format, answer }, bubbles: true, composed: true,
              }));
            }),
      }),
    );
  }
}

export function registerPortalElements() {
  if (!customElements.get('portal-ask-panel')) {
    customElements.define('portal-ask-panel', PortalAskPanelElement);
  }
  // Same pattern wraps ChartPanel (<portal-chart>) and DraggableCard
  // (<portal-card>) — added as each component is extracted to v1.
}

registerPortalElements();
