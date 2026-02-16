import React from "react";
import { AutoLine, CheckboxLine, TypeContext } from "@framework/Lines";
import { DomainRoleEntity } from "../../Meros.Project/Meros.Project";
import { MemberResponsibilityEntity } from "../Responsibilities/Meros.PortfolioExt.Responsibilities";

export default function MemberResponsibility(p: { ctx: TypeContext<MemberResponsibilityEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.member)} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.responsibility)} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(a => a.responsibilityGroup)} />
        </div>
      </div>
    </div>
  );
}
