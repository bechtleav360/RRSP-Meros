import React from "react";
import { AutoLine, TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ChangeRequestCommentEntity, ChangeRequestEntity, GoalEntity } from "../Meros.PlanningProject.PSC";
import { renderBorderedHtml } from "../PSCClient";

export default function ChangeRequest(p: { ctx: TypeContext<ChangeRequestCommentEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4, });

  return (
    <div>
      {!ctx.value.isNew && <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(cr => cr.user)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(cr => cr.date)} />
        </div>
      </div>}
      <AutoLine ctx={ctx.subCtx(cr => cr.comment, { formGroupStyle: 'Basic' })} />
    </div>
  );
}
