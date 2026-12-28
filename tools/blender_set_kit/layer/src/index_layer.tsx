// The people layer's Remotion entry (tools/threejs_set/render.sh renders the composition "Layer").
import React from 'react';
import {registerRoot, Composition} from 'remotion';
import {Layer, TOTAL, SUB} from './PeopleLayer';
const Root = () => (<Composition id="Layer" component={Layer} durationInFrames={TOTAL * SUB} fps={30} width={1080} height={1920} />);
registerRoot(Root);
