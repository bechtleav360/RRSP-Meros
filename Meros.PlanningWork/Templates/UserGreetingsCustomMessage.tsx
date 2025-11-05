import React from "react";
import { getToString } from "@framework/Signum.Entities";
import { ResourcePlanMessage } from "../Meros.Planning";
import { AuthClient } from "../../../Framework/Extensions/Signum.Authorization/AuthClient";
import { DateTime } from 'luxon'

export default function UserGreetingsCustomMessage(): React.JSX.Element {
  return <div className='text-secondary'>{ResourcePlanMessage.HeresYourWorkOverviewForToday.niceToString()}</div>
}
export function UserNameWithIcon(): React.JSX.Element {
  const user = AuthClient.currentUser();
  const userName = getToString(user) || 'User';
  return <strong>{DateTime.now().hour < 12 ? ResourcePlanMessage.GoodMorning0.niceToString(userName) : ResourcePlanMessage.GoodAfternoon0.niceToString(userName)}</strong>
}
