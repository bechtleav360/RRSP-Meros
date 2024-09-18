import React from "react";
import { AutoLine, EntityRepeater, TypeContext } from "@framework/Lines";
import { PlanningEntity } from "../Meros.Career.Planning";
import { Cryptography } from '../../Career/Cryptography'
import { JavascriptMessage, toLite } from "@framework/Signum.Entities";
import { EntityLink } from "../../../../Framework/Signum/React/Search";

export default function Planning(p: { ctx: TypeContext<PlanningEntity> }): React.JSX.Element | string {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  
  var userSalary = Cryptography.useUserSalaryLevel(ctx.value.user);

  if(userSalary === undefined)
    return JavascriptMessage.loading.niceToString();

  return (
    <div>

      <div className="row">
        <div className="col-sm-3">
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(pl => pl.user)} readOnly />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(pl => pl.date)} />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-3">
          {userSalary == "locked" ? userSalary : userSalary && <EntityLink lite={toLite(userSalary)} />}
        </div>
        <div className="col-sm-9">
          <EntityRepeater ctx={ctx.subCtx(pl => pl.targets)} find={false} create />
        </div>
      </div>

    </div>
  );
}
