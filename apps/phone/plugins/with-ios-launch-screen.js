const { readFileSync } = require('node:fs');
const { CodeGenerator, withAppDelegate, withInfoPlist } = require('expo/config-plugins');

module.exports = function withIosLaunchScreen(config) {
  config = withAppDelegate(config, (mod) => {
    mod.modResults.contents = CodeGenerator.mergeContents({
      src: mod.modResults.contents,
      newSrc: readFileSync(require.resolve('./launch-motion.swift'), 'utf8').trimEnd(),
      tag: 'huddle-launch-motion',
      anchor: /class ReactNativeDelegate: ExpoReactNativeFactoryDelegate \{/,
      offset: 1,
      comment: '//',
    }).contents;
    return mod;
  });

  return withInfoPlist(config, (mod) => {
    // Let iOS draw the assets directly while Expo loads the matching storyboard.
    delete mod.modResults.UILaunchStoryboardName;
    mod.modResults.UILaunchScreen = {
      UIColorName: 'SplashScreenBackground',
      UIImageName: 'SplashScreenLogo',
      UIImageRespectsSafeAreaInsets: false,
    };
    return mod;
  });
};
