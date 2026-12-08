import type { Pool } from 'pg';
import { hash } from '@node-rs/argon2';
import { DEMO_PASSWORD, L, names, DESTINATIONS, CATEGORIES, DESC, DEMO_NOTE, INCL, EXCL, POLICY, EXPS, PARTNERS } from '../src/server/demo-data';
export { DEMO_PASSWORD };

export async function seedDemo(pool: Pool) {
  const pw = await hash(DEMO_PASSWORD);
  const user = async (email: string, name: string, role: string) =>
    (await pool.query(`INSERT INTO users(email,password_hash,display_name,role,email_verified_at,is_demo) VALUES ($1,$2,$3,$4,now(),true)
      ON CONFLICT (lower(email)) DO UPDATE SET display_name=EXCLUDED.display_name RETURNING id`, [email, pw, name, role])).rows[0].id as string;
  await user('voyageur@demo.dora.test', 'Voyageur Démo', 'traveler');
  await user('voyageur2@demo.dora.test', 'Voyageur Démo 2', 'traveler');
  await user('admin@demo.dora.test', 'Admin Démo', 'admin');
  const dest: Record<string, string> = {}; const cat: Record<string, string> = {};
  for (const d of DESTINATIONS) dest[d.slug] = (await pool.query(`INSERT INTO destinations(slug,name,center) VALUES ($1,$2,ST_SetSRID(ST_MakePoint($3,$4),4326)::geography)
    ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name RETURNING id`, [d.slug, names(d.name), d.lng, d.lat])).rows[0].id;
  let pos = 0;
  for (const c of CATEGORIES) cat[c.slug] = (await pool.query(`INSERT INTO categories(slug,name,icon,position) VALUES ($1,$2,$3,$4)
    ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name RETURNING id`, [c.slug, names(c.name), c.icon, pos++])).rows[0].id;
  const partnerIds: string[] = [];
  for (let i = 0; i < PARTNERS.length; i++) {
    const owner = await user(`partenaire${i + 1}@demo.dora.test`, PARTNERS[i], 'partner');
    const ex = await pool.query('SELECT id FROM partners WHERE owner_user_id=$1', [owner]);
    partnerIds.push(ex.rows[0]?.id ?? (await pool.query(`INSERT INTO partners(owner_user_id,display_name,status,is_demo) VALUES ($1,$2,'active',true) RETURNING id`, [owner, PARTNERS[i]])).rows[0].id);
  }
  for (const e of EXPS) {
    const r = await pool.query(`INSERT INTO experiences(slug,partner_id,destination_id,category_id,status,price_minor,currency,duration_minutes,capacity,location,languages,accessibility,cancellation_policy,is_demo)
      VALUES ($1,$2,$3,$4,'published',$5,'MAD',$6,$7,ST_SetSRID(ST_MakePoint($9,$8),4326)::geography,'{fr,en}','{}',$10,true)
      ON CONFLICT (slug) DO NOTHING RETURNING id`, [e.slug, partnerIds[e.partner], dest[e.dest], cat[e.cat], e.mad * 100, e.min, e.cap, e.lat, e.lng, names(POLICY)]);
    if (!r.rowCount) continue;
    const id = r.rows[0].id;
    for (let i = 0; i < 4; i++) await pool.query(`INSERT INTO experience_translations(experience_id,locale,title,description,inclusions,exclusions) VALUES ($1,$2,$3,$4,$5,$6)`,
      [id, L[i], e.t[i], `${DESC[e.cat][i]} ${DEMO_NOTE[i]}`, INCL[i], EXCL[i]]);
    for (const wd of e.days) for (const t of e.times) await pool.query('INSERT INTO availability_rules(experience_id,weekday,start_time,capacity) VALUES ($1,$2,$3,$4)', [id, wd, t, e.cap]);
  }
}
