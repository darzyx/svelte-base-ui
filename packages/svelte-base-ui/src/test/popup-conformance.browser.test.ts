import { describePopupBrowserConformance } from './popupConformanceTests.browser.js';

describePopupBrowserConformance({ kind: 'popover' });
describePopupBrowserConformance({ kind: 'dialog' });
describePopupBrowserConformance({ kind: 'alert-dialog' });
describePopupBrowserConformance({ kind: 'tooltip' });
describePopupBrowserConformance({ kind: 'preview-card' });
describePopupBrowserConformance({ kind: 'menu' });
describePopupBrowserConformance({ kind: 'select' });
describePopupBrowserConformance({ kind: 'combobox' });
