import type { ChangeLogDic } from "@framework/Basics/ChangeLogClient";

export default {
  "2025-07-04": ["add worklog overview", "show worklog warning when user didn't have worklog for last 7 days"],
  "2025-07-01": ["add yearly goal to user profile"],
  "2025-06-16": ["add IBOF and Micro / Macro time"],
  "2025-03-25": ["consider user contract on calendar progress"],
  "2025-03-13": ["fix worklog row format"],
  "2025-02-03": ["make order position mandatory for all worklogs"],
  "2025-01-21": ["add rejected work log message on calendar"],
  "2024-09-11": ["add special resource end date"],
  "2024-07-15": ["fix Day lock for weekends"],
  "2024-07-08": ["add customer work location"],
  "2024-03-25": ["fix Sync Area to Team matching"],
  "2024-03-04": ["fix worklog reminder"],
  "2024-02-28": ["fix billing rules"],
  "2024-02-02": ["fix editing locked work log"],
  "2024-01-19": ["fix worklog reminder"],
  "2024-01-18": ["fix worklog reminder for weekends", "fix order overbooking"],
  "2024-01-15": ["fix reminder task exception"],
  "2024-01-09": ["fix closed day reminder bug"],
  "2023-12-19": ["fix full day event title"],
  "2023-12-15": ["prevent to show the operations that user has not access", "fix Abwesend (Urlaub) comment problem"],
  "2023-12-14": ["add permission to unlock approved days"],

} as ChangeLogDic;



