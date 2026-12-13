import { supabase } from './supabase'

export async function rpc(name, parameters = {}) {
  const { data, error } = await supabase.rpc(name, parameters)
  if (error) throw error
  return data
}

async function read(table, configure = q => q) {
  const { data, error } = await configure(supabase.from(table).select('*'))
  if (error) throw error
  return data
}

export const api = {
  households: () => read('households', q => q.order('created_at')),
  releaseRequests: id => read('sticker_release_requests', q => q.eq('owner_household_id', id).eq('status', 'pending').order('created_at')),
  members: id => read('household_members', q => q.eq('household_id', id).order('joined_at')),
  teams: id => read('household_teams', q => q.eq('household_id', id).order('created_at')),
  tags: id => read('chore_tags', q => q.eq('household_id', id).is('deleted_at',null).order('created_at')),
  activity: (id, since) => read('chore_completions', q => q.eq('household_id', id).gte('chore_date', since).order('completed_at', { ascending: false }).limit(3000)),
  choreHistory: async ({ householdId, from, through, userId, userIds, excludeUserIds, groupBy, offset = 0 }) => {
    if (userIds && !userIds.length) return { chores: [], total: 0 }
    let query = supabase.from('chore_completions').select('*', { count: 'exact' })
      .eq('household_id', householdId)
    if (from) query = query.gte('chore_date', from)
    if (through) query = query.lte('chore_date', through)
    if (userId) query = query.eq('user_id', userId)
    if (userIds) query = query.in('user_id', userIds)
    if (excludeUserIds?.length) query = query.or(`user_id.is.null,user_id.not.in.(${excludeUserIds.join(',')})`)
    if (groupBy==='person') query = query.order('user_id', { ascending: true, nullsFirst: false })
    const { data, count, error } = await query.order('chore_date', { ascending: false }).order('completed_at', { ascending: false }).order('id', { ascending: false }).range(offset, offset + 49)
    if (error) throw error
    return { chores: data || [], total: count || 0 }
  },
  notifications: () => read('notifications', q => q.order('created_at', { ascending: false }).limit(100)),
}

export function localDate(timezone, date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}

export function weekStart(timezone) {
  const today = localDate(timezone)
  const date = new Date(today + 'T12:00:00Z')
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7)
  return date.toISOString().slice(0, 10)
}
