// Вкладає зібрану гру (mobile/www, npm run build:app) у нативні проєкти під час `expo prebuild`.
const { cpSync, existsSync, rmSync } = require('node:fs');
const path = require('node:path');
const { withAndroidManifest, withDangerousMod, withXcodeProject } = require('expo/config-plugins');

function gameDir(root) {
  const dir = path.join(root, 'www');
  if (!existsSync(path.join(dir, 'index.html'))) throw new Error('Немає mobile/www: спершу `npm run build:app` у корені репозиторію');
  return dir;
}

// Android: assets/www → file:///android_asset/www/
const withAndroid = (config) => withDangerousMod(config, ['android', (c) => {
  const to = path.join(c.modRequest.platformProjectRoot, 'app/src/main/assets/www');
  rmSync(to, { recursive: true, force: true });
  cpSync(gameDir(c.modRequest.projectRoot), to, { recursive: true });
  return c;
}]);

// Android 11+ ховає застосунок камери, доки його не назвали в <queries>: без цього кнопка «Камера» нічого не робить
const CAMERA = 'android.media.action.IMAGE_CAPTURE';
const withCamera = (config) => withAndroidManifest(config, (c) => {
  const { manifest } = c.modResults;
  manifest.queries ??= [];
  if (!JSON.stringify(manifest.queries).includes(CAMERA)) manifest.queries.push({ intent: [{ action: [{ $: { 'android:name': CAMERA } }] }] });
  return c;
});

// iOS: крок збірки копіює теку в .app до підпису
const withIos = (config) => withXcodeProject(config, (c) => {
  gameDir(c.modRequest.projectRoot);
  const project = c.modResults, name = 'Copy game';
  const phases = project.hash.project.objects.PBXShellScriptBuildPhase ?? {};
  if (!Object.values(phases).some((p) => p?.name === `"${name}"`)) {
    project.addBuildPhase([], 'PBXShellScriptBuildPhase', name, project.getFirstTarget().uuid, {
      shellPath: '/bin/sh',
      shellScript: 'set -e\nrsync -a --delete "$PROJECT_DIR/../www/" "$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH/www/"\n',
    });
  }
  return c;
});

module.exports = (config) => withIos(withCamera(withAndroid(config)));
