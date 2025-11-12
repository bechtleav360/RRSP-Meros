import React from "react";
import { getToString } from "@framework/Signum.Entities";
import { AuthClient } from "../../../Framework/Extensions/Signum.Authorization/AuthClient";
import { DateTime } from 'luxon'
import { MyProjectsMessage } from "./Meros.PlanningProject.MyProjects";


export default function UserGreetingsPart(): React.JSX.Element {
  const user = AuthClient.currentUser();
  const userName = getToString(user) || 'User';
  return (
    <div>
      <strong>
        {DateTime.now().hour < 12 ? MyProjectsMessage.GoodMorning0.niceToString(userName) : MyProjectsMessage.GoodAfternoon0.niceToString(userName)}
      </strong>
      <div className='text-secondary'>{MyProjectsMessage.HeresYourWorkOverviewForToday.niceToString()}</div>
    </div>
  );
}
