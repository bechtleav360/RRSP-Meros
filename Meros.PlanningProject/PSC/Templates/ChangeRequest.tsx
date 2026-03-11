import React from "react";
import { AutoLine, TypeContext } from "@framework/Lines";
import { ChangeRequestCommentEntity, ChangeRequestEntity, GoalEntity } from "../Meros.PlanningProject.PSC";
import { renderBorderedHtml } from "../PSCClient";
import { SearchControl } from "@framework/Search";

export default function ChangeRequest(p: { ctx: TypeContext<ChangeRequestEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4, readOnly: true });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(cr => cr.domain)} readOnly />
          <AutoLine ctx={ctx.subCtx(cr => cr.requestDate)} />
          <AutoLine ctx={ctx.subCtx(cr => cr.priority)} />
          <AutoLine ctx={ctx.subCtx(cr => cr.status)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(cr => cr.costEstimate)} />
          <AutoLine ctx={ctx.subCtx(cr => cr.exactCost)} />
          <AutoLine ctx={ctx.subCtx(cr => cr.attachments)} />
          <AutoLine ctx={ctx.subCtx(cr => cr.generatedFile)} hideIfNull />
        </div>
      </div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(cr => cr.changeRequestAdoptedBy)} mandatory />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(cr => cr.changeRequestAdoptedOn)} mandatory />
        </div>
      </div>
      <AutoLine ctx={ctx.subCtx(cr => cr.title, { formGroupStyle: 'Basic' })} />
      {renderBorderedHtml(ctx.subCtx(cr => cr.summary), () => null, { minHeight: 52 })}
      {renderBorderedHtml(ctx.subCtx(cr => cr.implementationRisks), () => null, { minHeight: 52 })}
      {renderBorderedHtml(ctx.subCtx(cr => cr.nonImplementationRisks), () => null, { minHeight: 52 })}
      <SearchControl
        findOptions={{
          queryName: ChangeRequestCommentEntity,
          filterOptions: [{ token: ChangeRequestCommentEntity.token(cr => cr.changeRequest), value: ctx.value, frozen: true }]
        }}
      />
    </div>
  );
}
