/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Timesheet 365 mock-up: create the session store before view modules register (they may read T.title* at load time).
 */
(function () {
  "use strict";
  const T = window.T365;
  if (T.store) return;
  T.store = TS.store.create("timesheet-365", (today) => T.seed(today), { version: 3 });
})();