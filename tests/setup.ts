// happy-dom does not know @layer yet. CSS changes must be checked in a real browser.
if (typeof CSSStyleSheet !== "undefined") CSSStyleSheet.prototype.insertRule = () => 0;
