import * as React from 'react'
import { EntityLine, EntityTable, TypeContext, AutoLine } from '@framework/Lines'
import { EducationEntity, ExperienceEntity } from '../Meros.Career';

export default function Education(p: { ctx: TypeContext<EducationEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 3 });

  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(s => s.user)} readOnly />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.usedSkills)} />

        </div>
      </div>

      <AutoLine ctx={ctx.subCtx(s => s.projectName)} readOnly />

      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(s => s.company)} readOnly />
        </div>

        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(s => s.from)} readOnly />
        </div>

        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(s => s.to)} readOnly />
        </div>
      </div>


    </div>
  );
}
