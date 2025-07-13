import React from "react";
import { AutoLine, EntityRepeater, EntityStrip, EntityTable, TypeContext } from "../../../Framework/Signum/React/Lines";
import { ObjectiveEntity} from "../Meros.Portfolio";

export default function Objective(p: { ctx: TypeContext<ObjectiveEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <div className="row">
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(a => a.scope)} readOnly />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(a => a.acceptedBy)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(a => a.deadline)} />
        </div>
        <div className="col-sm-3">
          <EntityStrip ctx={ctx.subCtx(a => a.parentKeyResults)} />
        </div>
      </div>
      <AutoLine ctx={ctx.subCtx(a => a.title)} />
      <AutoLine ctx={ctx.subCtx(a => a.description)} />
      <AutoLine ctx={ctx.subCtx(a => a.otherInformation)} />
      <EntityRepeater ctx={ctx.subCtx(a => a.keyResults)} getComponent={krCtx => <div>

        <div className="row">
          <div className="col-sm-6">
            <AutoLine ctx={krCtx.subCtx(kr => kr.title)} />
          </div>
          <div className="col-sm-6">
            <AutoLine ctx={krCtx.subCtx(kr => kr.description)} />
          </div>
        </div>

        <div className="row">
          <div className="col-sm-2">
            <AutoLine ctx={krCtx.subCtx(kr => kr.weight)} />
          </div>
          <div className="col-sm-2">
            <AutoLine ctx={krCtx.subCtx(kr => kr.baseValue)} mandatory={'warning'} />
          </div>
          <div className="col-sm-2">
            <AutoLine ctx={krCtx.subCtx(kr => kr.targetValue)} mandatory={'warning'} />
          </div>
          <div className="col-sm-2">
            <AutoLine ctx={krCtx.subCtx(kr => kr.targetDate)} />
          </div>
          <div className="col-sm-2">
            <AutoLine ctx={krCtx.subCtx(kr => kr.currentValue)} />
          </div>
          <div className="col-sm-2">
            <AutoLine ctx={krCtx.subCtx(kr => kr.progress)} />
          </div>
        </div>

        <div className="row">
          <div className="col-sm-6">
            <EntityTable ctx={krCtx.subCtx(kr => kr.childObjectives)} />
          </div>
        </div>

      </div>}

      />
    </div>
  );
}
