const {
  AndroidConfig,
  createRunOncePlugin,
  withAndroidStyles,
  withMainActivity,
} = require('expo/config-plugins');

const CUTOUT_ITEM_NAME = 'android:windowLayoutInDisplayCutoutMode';
const FOCUS_METHOD_MARKER = 'override fun onWindowFocusChanged(hasFocus: Boolean)';

function ensureCutoutStyle(styles, parentName) {
  return AndroidConfig.Styles.assignStylesValue(styles, {
    add: true,
    parent: { name: parentName },
    name: CUTOUT_ITEM_NAME,
    value: 'shortEdges',
    targetApi: '28',
  });
}

function addKotlinImport(contents, importLine) {
  if (contents.includes(importLine)) {
    return contents;
  }
  return contents.replace(/^(package [^\r\n]+)/, `$1\n${importLine}`);
}

const withFullscreenAndroid = (config) => {
  config = withAndroidStyles(config, (modConfig) => {
    modConfig.modResults = ensureCutoutStyle(modConfig.modResults, 'AppTheme');
    modConfig.modResults = ensureCutoutStyle(modConfig.modResults, 'Theme.App.SplashScreen');
    return modConfig;
  });

  config = withMainActivity(config, (modConfig) => {
    let contents = modConfig.modResults.contents;

    contents = addKotlinImport(contents, 'import androidx.core.view.WindowInsetsCompat');
    contents = addKotlinImport(contents, 'import androidx.core.view.WindowInsetsControllerCompat');

    if (!contents.includes(FOCUS_METHOD_MARKER)) {
      const focusMethod = `
  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (hasFocus) {
      val controller = WindowInsetsControllerCompat(window, window.decorView)
      controller.systemBarsBehavior =
        WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
      controller.hide(WindowInsetsCompat.Type.statusBars())
    }
  }
`;
      const lastBraceIndex = contents.lastIndexOf('}');
      if (lastBraceIndex !== -1) {
        contents = contents.slice(0, lastBraceIndex) + focusMethod + contents.slice(lastBraceIndex);
      }
    }

    modConfig.modResults.contents = contents;
    return modConfig;
  });

  return config;
};

module.exports = createRunOncePlugin(withFullscreenAndroid, 'with-fullscreen-android', '1.0.0');
