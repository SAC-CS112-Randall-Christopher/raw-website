import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);
const { outputText } = ts.transpileModule(readFileSync(new URL("../app/demos/demo-player.tsx", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
});

function demoHarness(allow) {
  const scripts = [], players = [], plays = [];
  let source = null, effect, onPreferenceChange;
  const context = {
    URLSearchParams, queueMicrotask,
    window: { location: { origin: "https://randallautomationworks.com" } },
    document: { createElement: () => ({ addEventListener() {} }), head: { append: script => scripts.push(script) } },
  };
  const frame = { current: { isConnected: true, focus() {} } };
  const dependencies = {
    react: {
      useState: () => [source, next => { source = next; }],
      useRef: () => frame,
      useEffect: run => { effect = run; },
    },
    "../../lib/google-analytics": {
      subscribeToGoogleAnalyticsPreference(callback) {
        onPreferenceChange = callback;
        return () => { onPreferenceChange = undefined; };
      },
    },
    "../../lib/marketing-client": {
      demoPlayAllowed: () => allow,
      recordDemoPlay: demoId => { if (allow) plays.push(demoId); return allow; },
    },
  };
  const compiled = { exports: {} };
  vm.runInNewContext(`(function(require,module,exports){${outputText}\n})`, context)(
    name => dependencies[name] ?? require(name), compiled, compiled.exports,
  );
  const render = () => compiled.exports.DemoPlayer({
    demoId: "huntress", vendor: "Huntress", title: "Vendor demo", videoId: "FiGnykYVkQE", start: 574,
  }).props.children;

  return {
    render, scripts, players, plays,
    open() {
      const button = render();
      assert.equal(button.type, "button");
      assert.equal(scripts.length, 0);
      button.props.onClick();
      const iframe = render();
      assert.equal(iframe.type, "iframe");
      effect();
      return new URL(iframe.props.src);
    },
    async apiReady() {
      context.window.YT = {
        PlayerState: { PLAYING: 1 },
        Player: class {
          constructor(iframe, options) {
            assert.equal(iframe, frame.current);
            players.push(options.events);
          }
        },
      };
      context.window.onYouTubeIframeAPIReady();
      await Promise.resolve();
    },
    setAllowed(value) {
      allow = value;
      onPreferenceChange?.();
    },
  };
}

test("an opted-in embed counts once only after YouTube reports playback", async () => {
  const demo = demoHarness(true);
  const url = demo.open();
  assert.equal(url.host, "www.youtube-nocookie.com");
  assert.equal(url.searchParams.get("enablejsapi"), "1");
  assert.equal(url.searchParams.get("origin"), "https://randallautomationworks.com");
  assert.equal(url.searchParams.get("start"), "574");
  assert.equal(demo.scripts.length, 1);
  assert.equal(demo.scripts[0].src, "https://www.youtube.com/iframe_api");
  assert.deepEqual(demo.plays, []);
  await demo.apiReady();
  const [event] = demo.players;
  event.onReady({ target: { getPlayerState: () => -1 } });
  event.onStateChange({ data: 3 });
  assert.deepEqual(demo.plays, []);
  event.onStateChange({ data: 1 });
  event.onStateChange({ data: 2 });
  event.onStateChange({ data: 1 });
  assert.deepEqual(demo.plays, ["huntress"]);
});

test("a playing state verified when the API becomes ready is counted once", async () => {
  const demo = demoHarness(true);
  demo.open();
  await demo.apiReady();
  const [event] = demo.players;
  event.onReady({ target: { getPlayerState: () => 1 } });
  event.onStateChange({ data: 1 });
  assert.deepEqual(demo.plays, ["huntress"]);
});

test("declining analytics preserves playback without JS API or reporting", () => {
  const demo = demoHarness(false);
  const url = demo.open();
  demo.setAllowed(true);
  assert.equal(url.searchParams.get("enablejsapi"), null);
  assert.equal(url.searchParams.get("autoplay"), "1");
  assert.equal(demo.scripts.length, 0);
  assert.deepEqual(demo.plays, []);
});

test("withdrawing opt-in stops reporting and a later opt-in does not backfill", async () => {
  const demo = demoHarness(true);
  demo.open();
  await demo.apiReady();
  const [event] = demo.players;
  demo.setAllowed(false);
  event.onStateChange({ data: 1 });
  demo.setAllowed(true);
  event.onStateChange({ data: 1 });
  assert.deepEqual(demo.plays, []);
});
