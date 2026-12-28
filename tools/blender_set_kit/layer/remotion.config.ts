// The set kit's people layer: Remotion config of ricks/remotion.config.ts, with @story = src/videos/$VIDEO seen
// from this folder (tools/threejs_set/render.sh runs Remotion here).
import {Config} from '@remotion/cli/config';
import path from 'path';
import webpack from 'webpack';
if (process.platform === 'darwin') Config.setChromiumOpenGlRenderer('angle');
if (process.platform === 'win32') Config.setChromiumOpenGlRenderer('angle');
Config.setDelayRenderTimeoutInMilliseconds(300000);
Config.overrideWebpackConfig((c) => {
  const v = process.env.VIDEO || '01_example';
  const full = process.env.REMOTION_LOOK === 'full';
  const plugins = full ? [...(c.plugins ?? []), new webpack.NormalModuleReplacementPlugin(/(^|\/)chars\/(rig|charparts|faceLight)$/, (r: any) => { r.request = r.request.replace(/chars\/(rig|charparts|faceLight)$/, 'chars_full/$1'); })] : c.plugins;
  return {...c, plugins, resolve: {...c.resolve, alias: {...(c.resolve?.alias ?? {}), '@story': path.resolve(process.cwd(), '../../../src/videos', v)}}};
});
