import React from "react";
import { getToString } from "@framework/Signum.Entities";
import { AuthClient } from "../../../Framework/Extensions/Signum.Authorization/AuthClient";
import { DateTime } from 'luxon'
import { MyWorkMessage } from "./Meros.PlanningProject.MyProjects";

export default function UserGreetingsCustomMessage(): React.JSX.Element {
  return <div className='text-secondary'>{MyWorkMessage.HeresYourWorkOverviewForToday.niceToString()}</div>
}
export function UserNameWithIcon(): React.JSX.Element {
  const user = AuthClient.currentUser();
  const userName = getToString(user) || 'User';
  return <strong>{DateTime.now().hour < 12 ? MyWorkMessage.GoodMorning0.niceToString(userName) : MyWorkMessage.GoodAfternoon0.niceToString(userName)}</strong>
}
