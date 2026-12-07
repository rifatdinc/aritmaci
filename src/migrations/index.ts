import * as migration_20261130_124430_baseline from './20261130_124430_baseline'
import * as migration_20261207_testimonial_media from './20261207_testimonial_media'

export const migrations = [
  {
    up: migration_20261130_124430_baseline.up,
    down: migration_20261130_124430_baseline.down,
    name: '20261130_124430_baseline',
  },
  {
    up: migration_20261207_testimonial_media.up,
    down: migration_20261207_testimonial_media.down,
    name: '20261207_testimonial_media',
  },
]
