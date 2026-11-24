const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');

let nativePressability;
function loadNativePressability() {
  if (nativePressability) return nativePressability;
  const filename = path.resolve(__dirname, '../../node_modules/react-native/Libraries/Pressability/Pressability.js');
  const mod = new Module(filename, module); mod.filename = filename; mod.paths = module.paths;
  const mocks = {
    '../../src/private/featureflags/ReactNativeFeatureFlags': { shouldPressibilityUseW3CPointerEventsForHover: () => false },
    '../Components/Sound/SoundManager': { playTouchSound() {} },
    '../ReactNative/UIManager': { measure: (_tag, measured) => measured(0, 0, 44, 44, 0, 0) },
    '../StyleSheet/Rect': { normalizeRect: value => value }, '../Utilities/Platform': { OS: 'ios' },
    './HoverState': { isHoverEnabled: () => false }, './PressabilityPerformanceEventEmitter.js': { emitEvent() {} },
  };
  mod.require = id => Object.hasOwn(mocks, id) ? mocks[id] : Module.prototype.require.call(mod, id);
  const { code } = require('@babel/core').transformSync(fs.readFileSync(filename, 'utf8'), {
    filename, babelrc: false, configFile: false, presets: ['module:@react-native/babel-preset'],
  });
  mod._compile(code, filename);
  return nativePressability = mod.exports.default;
}
const touch = (x = 22, y = 22) => ({ currentTarget: 1, persist() {}, nativeEvent: { pageX: x, pageY: y } });

module.exports = { loadNativePressability, touch };
