import type { ChangeLogDic } from "@framework/Basics/ChangeLogClient";

export default {
  "2025-07-09": ["add new properties to project requirement"],
  "2025-06-27": ["fix import work packages"],
  "2025-06-18": ["add work package import from excel"],
  "2025-03-25": ["fix project planner exported svg and saving issues"], // shared but keeps here due to project nature
  "2025-02-17": ["fix exporting the chart"],
  "2025-02-12": ["Planner changes: add color to WP, export chart, fix summary, rounding up the duration and efforts to half day"], // shared but WP-centered
  "2025-02-05": ["add Project Plan"],
  "2025-01-21": ["PSC: add Sibling and Child with Empty title", "PSC: support Ctrl+Enter to create sibling", "PSC: support Esc to cancel new sibling or child"],
  "2025-01-08": ["add Breadcrumb to PSC"],
  "2025-01-03": ["new UI for PSC"],
  "2024-12-11": ["fix Project Charter"],
  "2024-11-29": ["Business Case changes"],
  "2024-11-26": ["fix Work Package Sprint"],
  "2024-11-19": ["Business Case changes"],
  "2024-11-11": ["merge tabs in Business Case"],
  "2024-11-04": ["add Business Case"],
  "2024-10-22": ["fix WP diagram, end date calculation"],
  "2024-10-15": ["remove Project Resource Planning when Archiving the Project"],
  "2024-10-10": ["disable expand level button when reaches to last level"],
  "2024-09-06": ["update WP progress based on children progresses"],
  "2024-08-28": ["fix WP diagram"],
  "2024-08-21": ["add Help Icon to PSC and WP"],
  "2024-08-13": ["deliverables chart with full title rendering", "add unit for requirement, service and service template estimation"],
  "2024-07-29": ["set WP color on diagram"],
  "2024-07-15": ["fix WP diagram for big plans"],
  "2024-07-10": ["export WP to PDF and Excel", "fix WP diagram warning", "add Cost Estimate to Change Request"],
  "2024-07-08": ["remove WBS"],
  "2024-07-04": ["add Project Change Request to PSC"],
  "2024-06-28": ["add move to PSC", "update requirement import"],
  "2024-06-12": ["add Work Package Summary"],
  "2024-05-31": ["add Project Work Package Diagram"],
  "2024-05-22": ["fix PSC export to Excel", "Export deliverable diagram to svg"],
  "2024-05-07": ["PSC changes"],
  "2024-03-04": ["add child and sibling to PSC"],
  "2024-03-01": ["fix ProjectRequirement performance problem"],
  "2024-02-23": ["in sprint HUB, add new task button and task drag and drop support", "add project deliverable"],
  "2024-02-22": ["export PSC to Excel"],
  "2024-02-21": ["add service template"],
  "2024-02-20": ["add import Project Requirement from excel", "fix performance issue", "fix parent search"],
  "2024-02-13": ["fix multi-user editing bug"], // generic, system-wide
  "2024-02-12": ["add project requirement, assumption, constrain, service"],
  "2024-02-09": ["add project goal"],
  "2024-02-07": ["war room changes"],
  "2024-02-05": ["add project topic"],
  "2024-02-02": ["add project notes"],
  "2024-01-16": ["add is header option to RASCI matrix"],
  "2024-01-11": ["export RASCI matrix to excel"],
  "2024-01-05": ["add RASCI matrix"],
  "2023-12-07": ["add project WBS visual editor"],
  "2023-11-21": ["add project WBS table editor"]
  //"2023-11-13": ["sample change log",],

} as ChangeLogDic;



