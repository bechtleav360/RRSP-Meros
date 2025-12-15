import type { ChangeLogDic } from "@framework/Basics/ChangeLogClient";

export default {
  "2025-06-30": ["fix remove project in Resource planning for Standard User"],
  "2025-06-23": ["ask to calculate start date when adding or changing prerequisites of work package", "add earliest possible end to planning"],
  "2025-04-07": ["add baseline view in planner"],
  "2025-03-25": ["fix project planner exported svg and saving issues", "add ou filter to work load", "fix resource planning exception"],
  "2025-03-13": ["fix absence overview start date calendar", "fix project plan default dates"],
  "2025-02-17": ["fix exporting the chart"],
  "2025-02-12": ["Planner changes: add color to WP, export chart, fix summary, rounding up the duration and efforts to half day"],
  "2025-02-03": ["add OU and Practice to Absence overview"],
  "2024-10-28": ["fix Change Request list number", "add Create new Absence time button", "fix date format in weekly view of resource planning"],
  "2024-10-16": ["move Absence Time to Absence Overview"],
  "2024-10-09": ["add Absence Overview", "add Change Request Comment"],
  "2024-09-26": ["add validation to user allocated capacity"],
  "2024-09-17": ["fix resource planning access denied exception"],
  "2024-09-09": ["fix move Task in Sprint Hub"],
  "2024-09-06": ["update WP progress based on children progresses"],
  "2024-08-20": ["fix WP Diagram when sprint start date is not Monday"],
  "2024-08-19": ["fix moving tasks in Sprint HUB", "fix Scroll on Deliverables Chart"],
  "2024-08-07": ["remove sprint start date restriction", "show unit of change request cost estimate", "fix locked week on Sprint HUB was modifiable", "fix absence time bug"],
  "2024-06-25": ["in Sprint HUB, add Column filter to select task", "remove archived project from default weekly plan"],
  "2024-06-24": ["fix Sprint HUB render problem on adding new task"],
  "2024-05-21": ["fix Sprint refresh problem on Sprint Hub"],
  "2024-04-23": ["fix Absence Time Email attachment"],
  "2024-04-05": ["show absence days on Sprint Hub"],
  "2024-04-04": ["fix overlapping Outlook vacations with Absence Time"],
  "2024-02-12": ["add plan for project members in resource planning", "fix planning number rounding problem"],
  "2024-02-01": ["add sprint week locking"],
  "2024-01-31": ["add sprint filters"],
  "2024-01-26": ["add sprint", "add sprint configuration", "add War room"],
  "2024-01-23": ["fix set 0 to Time Per Week"],
  "2024-01-17": ["fix resource planning Time = 0 exception", "add upcoming projects time to resource planning"],
  "2023-12-14": ["send a copy of absence Email to user", "add is task bookable for absence time"],
  "2023-12-05": ["add task and comment for other absence type"],
  "2023-11-14": ["add new filters to absence time", "fix Absence Time Email problem"]
  //"2023-11-13": ["sample change log",],

} as ChangeLogDic;



