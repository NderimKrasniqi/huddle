const { withAndroidManifest } = require('expo/config-plugins');

module.exports = function withLanCleartext(config) {
  return withAndroidManifest(config, (mod) => {
    const application = mod.modResults.manifest.application?.[0];
    if (application !== undefined) application.$['android:usesCleartextTraffic'] = 'true';
    const features = mod.modResults.manifest['uses-feature'] ??= [];
    for (const name of ['android.hardware.camera', 'android.hardware.camera.autofocus']) {
      const feature = features.find((entry) => entry.$['android:name'] === name);
      if (feature) feature.$['android:required'] = 'false';
      else features.push({ $: { 'android:name': name, 'android:required': 'false' } });
    }
    return mod;
  });
};
