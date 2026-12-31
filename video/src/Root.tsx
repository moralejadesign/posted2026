import { loadFont } from '@remotion/fonts'
import { Composition, registerRoot, staticFile } from 'remotion'
import { Film, type FilmProps } from './Film'
import { S } from './kit'
import { DURATION, FPS } from './time'

loadFont({ family: 'Geist', url: staticFile('geist.woff2'), weight: '100 900' })

registerRoot(() => (
  <Composition
    id="Wrapped"
    component={Film}
    width={S}
    height={S}
    fps={FPS}
    durationInFrames={DURATION}
    defaultProps={{ samples: 1, shutter: 0.5, sound: true } satisfies FilmProps}
    calculateMetadata={({ props }) => ({ fps: FPS * props.samples, durationInFrames: DURATION * props.samples })}
  />
))
