import type { Figures } from '../src/story/schema.js'
import { database } from './stories.js'

const DAILY = 20

export const saveFigures = async ({ year, impressions, followers, gained, weekday, places, roles }: Figures, client: string): Promise<boolean> => {
  const rows = await database()`
    with old as (delete from figures_limit where day < current_date - 1),
    allowed as (
      insert into figures_limit (client_hash) values (${client})
      on conflict (client_hash) do update set uses = figures_limit.uses + 1 where figures_limit.uses < ${DAILY}
      returning client_hash
    )
    insert into figures (year, impressions, followers, gained, weekday, places, roles)
    select ${year}::smallint, ${impressions}::bigint, ${followers}::bigint, ${gained}::bigint, ${weekday}::smallint, ${JSON.stringify(places)}::jsonb, ${JSON.stringify(roles)}::jsonb
    from allowed
    returning id
  `
  return rows.length === 1
}
