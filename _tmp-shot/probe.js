const { spawnSync } = require("child_process");
// Use Chrome headless with --dump-dom to render and then inspect widths via
// a small injected script is not possible; instead we take a screenshot and
// rely on visual checks.
console.log("noop");
