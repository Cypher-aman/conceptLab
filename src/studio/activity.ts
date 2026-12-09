export type ActivityEvent = { id:string; at:string; kind:'lesson'|'daily'; title:string; detail:string; href?:string }
export type ActivityDetails = Record<string, ActivityEvent[]>
export type NewActivity = Omit<ActivityEvent,'id'|'at'>
