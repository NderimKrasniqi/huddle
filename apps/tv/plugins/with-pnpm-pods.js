const { withPodfile } = require('expo/config-plugins');

module.exports = function withPnpmPods(config) {
  return withPodfile(config, (mod) => {
    // RNSVG cannot resolve the react-native-tvos alias from pnpm's real path.
    const root = "ENV['REACT_NATIVE_NODE_MODULES_DIR'] ||= File.expand_path('../node_modules', __dir__)";
    if (!mod.modResults.contents.includes(root)) {
      mod.modResults.contents = root + '\n' + mod.modResults.contents;
    }
    return mod;
  });
};
